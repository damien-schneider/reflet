/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import { scheduledFunctionNames } from "../../../test.fixtures";
import { SCHEDULER_SLACK_MS, setupTest } from "../../../test.helpers";
import {
  insertMonitor,
  STATUS_TEST_USERS,
  setupStatusTest,
} from "../status_seed.fixture";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const HOUR_MS = 3_600_000;
const CLOSE_WINDOW = "status/maintenances:closeMaintenanceWindow";
const EMAIL_SUBSCRIBERS = "status/incidentNotifications:emailSubscribers";

const setup = async (window: { endsAt: number; startsAt: number }) => {
  const seeded = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const { member, organizationId, otherOrganizationId, owner, t } = seeded;
  const [monitorId, foreignMonitorId] = await t.run(async (ctx) => [
    await insertMonitor(ctx, organizationId),
    await insertMonitor(ctx, otherOrganizationId),
  ]);
  const maintenanceId = await owner.mutation(
    api.status.maintenances.scheduleMaintenance,
    {
      affectedMonitorIds: [monitorId],
      message: "Expect short interruptions.",
      organizationId,
      title: "Database upgrade",
      ...window,
    }
  );
  const listed = () =>
    member.query(api.status.maintenances.listMaintenances, { organizationId });
  const failUntilOutage = async () => {
    for (const _failure of [1, 2, 3]) {
      await t.mutation(internal.status.healthCheck.recordCheck, {
        isUp: false,
        monitorId,
      });
    }
  };
  const activeIncidents = () =>
    member.query(api.status.incidents.getActiveIncidents, { organizationId });
  const scheduledCount = async (name: string) =>
    (await t.run((ctx) => scheduledFunctionNames(ctx))).filter(
      (scheduled) => scheduled === name
    ).length;
  return {
    ...seeded,
    activeIncidents,
    failUntilOutage,
    foreignMonitorId,
    listed,
    maintenanceId,
    monitorId,
    scheduledCount,
  };
};

const TOMORROW = { endsAt: NOW + 26 * HOUR_MS, startsAt: NOW + 24 * HOUR_MS };
const RUNNING = { endsAt: NOW + 2 * HOUR_MS, startsAt: NOW };
const update = api.status.maintenances.updateMaintenance;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("changing a maintenance", () => {
  test("edits the text, the window and the monitors", async () => {
    const { listed, maintenanceId, monitorId, owner } = await setup(TOMORROW);
    expect(await listed()).toMatchObject([
      { affectedMonitorIds: [monitorId], affectedMonitors: ["API"] },
    ]);

    await owner.mutation(update, {
      affectedMonitorIds: [],
      endsAt: NOW + 50 * HOUR_MS,
      maintenanceId,
      message: null,
      startsAt: NOW + 48 * HOUR_MS,
      title: " Storage upgrade ",
    });

    const [maintenance] = await listed();
    expect(maintenance).toMatchObject({
      affectedMonitorIds: [],
      endsAt: NOW + 50 * HOUR_MS,
      isActive: false,
      startsAt: NOW + 48 * HOUR_MS,
      title: "Storage upgrade",
    });
    expect(maintenance?.message).toBeUndefined();
  });

  test("leaves out-of-form fields alone and emails nobody unless asked", async () => {
    const { listed, maintenanceId, owner, scheduledCount } =
      await setup(TOMORROW);
    const alreadyAnnounced = await scheduledCount(EMAIL_SUBSCRIBERS);

    await owner.mutation(update, { maintenanceId, title: "Renamed" });
    expect(await listed()).toMatchObject([
      { ...TOMORROW, message: "Expect short interruptions.", title: "Renamed" },
    ]);
    expect(await scheduledCount(EMAIL_SUBSCRIBERS)).toBe(alreadyAnnounced);
    expect(await scheduledCount(CLOSE_WINDOW)).toBe(1);

    await owner.mutation(update, {
      endsAt: NOW + 30 * HOUR_MS,
      maintenanceId,
      notifySubscribers: true,
    });
    expect(await scheduledCount(EMAIL_SUBSCRIBERS)).toBe(alreadyAnnounced + 1);
    expect(await scheduledCount(CLOSE_WINDOW)).toBe(2);
  });

  test("refuses windows that make no sense", async () => {
    const { maintenanceId, owner } = await setup(RUNNING);

    await expect(
      owner.mutation(update, {
        maintenanceId,
        startsAt: NOW + HOUR_MS,
      })
    ).rejects.toThrow("already started");
    await expect(
      owner.mutation(update, { endsAt: NOW - HOUR_MS, maintenanceId })
    ).rejects.toThrow("must end after it starts");
    vi.setSystemTime(NOW + HOUR_MS);
    await expect(
      owner.mutation(update, { endsAt: NOW + HOUR_MS / 2, maintenanceId })
    ).rejects.toThrow("must end in the future");
    vi.setSystemTime(NOW + 3 * HOUR_MS);
    await expect(
      owner.mutation(update, { maintenanceId, title: "Too late" })
    ).rejects.toThrow("already ended");
  });

  test("a longer window keeps outages quiet until its new end", async () => {
    const { activeIncidents, failUntilOutage, maintenanceId, owner, t } =
      await setup(RUNNING);
    await owner.mutation(update, {
      endsAt: NOW + 4 * HOUR_MS,
      maintenanceId,
    });
    await failUntilOutage();

    vi.advanceTimersByTime(2 * HOUR_MS + SCHEDULER_SLACK_MS);
    await t.finishInProgressScheduledFunctions();
    expect(await activeIncidents()).toEqual([]);

    vi.advanceTimersByTime(2 * HOUR_MS);
    await t.finishInProgressScheduledFunctions();
    expect(await activeIncidents()).toHaveLength(1);
  });

  test("a monitor taken out of a running window is reported if it is down", async () => {
    const {
      activeIncidents,
      failUntilOutage,
      maintenanceId,
      organizationId,
      owner,
      t,
    } = await setup(RUNNING);
    await failUntilOutage();
    expect(await activeIncidents()).toEqual([]);
    const otherMonitorId = await t.run((ctx) =>
      insertMonitor(ctx, organizationId, { name: "Website" })
    );

    await owner.mutation(update, {
      affectedMonitorIds: [otherMonitorId],
      maintenanceId,
    });

    expect(await activeIncidents()).toMatchObject([
      { affectedMonitors: [{ name: "API" }], autoDetected: true },
    ]);
  });

  test("is for admins of the workspace, with its own monitors", async () => {
    const { foreignMonitorId, maintenanceId, member, outsider, owner } =
      await setup(TOMORROW);

    await expect(
      member.mutation(update, { maintenanceId, title: "Mine" })
    ).rejects.toThrow("Only admins can change maintenance");
    await expect(
      outsider.mutation(update, { maintenanceId, title: "Mine" })
    ).rejects.toThrow("access");
    await expect(
      owner.mutation(update, {
        affectedMonitorIds: [foreignMonitorId],
        maintenanceId,
      })
    ).rejects.toThrow("This monitor no longer exists");
  });
});
