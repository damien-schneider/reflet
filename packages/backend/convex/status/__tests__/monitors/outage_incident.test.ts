/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { setupTest } from "../../../test.helpers";
import {
  insertMonitor,
  STATUS_TEST_USERS,
  setupStatusTest,
} from "../status_seed.fixture";

const HOUR_MS = 3_600_000;

const setup = async (monitor: Partial<Doc<"statusMonitors">> = {}) => {
  const { organizationId, owner, t } = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const monitorId = await t.run((ctx) =>
    insertMonitor(ctx, organizationId, monitor)
  );
  const check = async (isUp: boolean, times = 1) => {
    for (let index = 0; index < times; index++) {
      await t.mutation(internal.status.healthCheck.recordCheck, {
        isUp,
        monitorId,
      });
    }
  };
  const setThreshold = (alertThreshold: number) =>
    owner.mutation(api.status.monitors.updateMonitor, {
      alertThreshold,
      monitorId,
    });
  const incidents = () =>
    t.run((ctx) => ctx.db.query("statusIncidents").collect());
  const statuses = async () => (await incidents()).map(({ status }) => status);
  return {
    check,
    incidents,
    monitorId,
    organizationId,
    owner,
    setThreshold,
    statuses,
    t,
  };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the incident Reflet opens for an outage", () => {
  test("opens when the threshold is lowered while the monitor is down", async () => {
    const { check, setThreshold, statuses } = await setup({
      alertThreshold: 5,
    });
    await check(false, 3);
    expect(await statuses()).toEqual([]);

    await setThreshold(2);
    await check(false);

    expect(await statuses()).toEqual(["investigating"]);
  });

  test("opens once per outage, also after somebody resolved it by hand", async () => {
    const { check, incidents, owner, setThreshold, statuses } = await setup();
    await check(false, 3);
    const [incident] = await incidents();
    if (!incident) {
      throw new Error("No incident was opened");
    }
    await owner.mutation(api.status.incidents.postIncidentUpdate, {
      incidentId: incident._id,
      message: "A known problem of our provider.",
      status: "resolved",
    });

    await check(false, 2);
    await setThreshold(1);
    await check(false);
    expect(await statuses()).toEqual(["resolved"]);

    await check(true);
    await check(false);
    expect(await statuses()).toEqual(["resolved", "investigating"]);
  });

  test("opens after a maintenance when the monitor did not come back", async () => {
    const { check, organizationId, statuses, t } = await setup();
    await t.run((ctx) =>
      ctx.db.insert("statusMaintenances", {
        affectedMonitorIds: [],
        createdAt: Date.now(),
        endsAt: Date.now() + HOUR_MS,
        organizationId,
        startsAt: Date.now() - 1,
        title: "Database upgrade",
        updatedAt: Date.now(),
      })
    );
    await check(false, 4);
    expect(await statuses()).toEqual([]);

    vi.setSystemTime(Date.now() + 2 * HOUR_MS);
    await check(false);

    expect(await statuses()).toEqual(["investigating"]);
  });

  test("is not doubled for a monitor that was down before Reflet kept track", async () => {
    const { check, monitorId, organizationId, statuses, t } = await setup({
      consecutiveFailures: 7,
      status: "major_outage",
    });
    await t.run((ctx) =>
      ctx.db.insert("statusIncidents", {
        affectedMonitorIds: [monitorId],
        autoDetected: true,
        createdAt: Date.now(),
        organizationId,
        severity: "major",
        startedAt: Date.now(),
        status: "investigating",
        title: "API is experiencing issues",
        updatedAt: Date.now(),
      })
    );

    await check(false, 2);

    expect(await statuses()).toEqual(["investigating"]);
  });
});
