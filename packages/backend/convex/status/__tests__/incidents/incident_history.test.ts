/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { setupTest } from "../../../test.helpers";
import {
  insertIncident,
  insertMonitor,
  STATUS_TEST_USERS,
  setupStatusTest,
} from "../status_seed.fixture";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const DAY_MS = 86_400_000;
const FIRST_PAGE = { cursor: null, numItems: 10 };

const setup = async () => {
  const seeded = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const { member, organizationId, t } = seeded;
  const addIncident = (overrides: Partial<Doc<"statusIncidents">> = {}) =>
    t.run((ctx) => insertIncident(ctx, organizationId, overrides));
  const list = (
    filters: { days?: number; resolvedOnly?: boolean } = {},
    paginationOpts: { cursor: string | null; numItems: number } = FIRST_PAGE
  ) =>
    member.query(api.status.incidents.listIncidents, {
      organizationId,
      paginationOpts,
      ...filters,
    });
  return { ...seeded, addIncident, list };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("incident list", () => {
  test("shows every incident newest first with its monitors and updates", async () => {
    const { addIncident, list, organizationId, otherOrganizationId, t } =
      await setup();
    const [monitorId, foreignMonitorId] = await t.run(async (ctx) => [
      await insertMonitor(ctx, organizationId),
      await insertMonitor(ctx, otherOrganizationId, { name: "Foreign" }),
    ]);
    await addIncident({
      affectedMonitorIds: [monitorId, foreignMonitorId],
      resolvedAt: NOW - 10 * DAY_MS + 60_000,
      startedAt: NOW - 10 * DAY_MS,
      subscribersNotifiedAt: NOW - 10 * DAY_MS,
      subscribersNotifiedCount: 128,
      title: "Older",
    });
    await addIncident({ status: "investigating", title: "Open now" });
    await t.run((ctx) =>
      insertIncident(ctx, otherOrganizationId, { title: "Not ours" })
    );

    const { page } = await list();

    expect(page).toMatchObject([
      { status: "investigating", title: "Open now" },
      {
        affectedMonitors: [
          {
            _id: monitorId,
            name: "API",
            url: "https://api.example.com/health",
          },
        ],
        autoDetected: false,
        resolvedAt: NOW - 10 * DAY_MS + 60_000,
        severity: "minor",
        startedAt: NOW - 10 * DAY_MS,
        subscribersNotifiedCount: 128,
        title: "Older",
        updates: [{ status: "investigating" }],
      },
    ]);
    expect(page[1]?.affectedMonitors).toHaveLength(1);
  });

  test("filters by whole UTC days and by resolved, and pages through the rest", async () => {
    const { addIncident, list } = await setup();
    const firstIncludedDay = Date.parse("2026-09-16T00:00:00Z");
    await addIncident({ startedAt: firstIncludedDay - 1, title: "Too old" });
    await addIncident({ startedAt: firstIncludedDay, title: "First day" });
    await addIncident({ startedAt: NOW - DAY_MS, title: "Yesterday" });
    await addIncident({ status: "monitoring", title: "Open" });

    const recent = await list({ days: 90 });
    expect(recent.page.map(({ title }) => title)).toEqual([
      "Open",
      "Yesterday",
      "First day",
    ]);
    expect(
      (await list({ days: 90, resolvedOnly: true })).page.map(
        ({ title }) => title
      )
    ).toEqual(["Yesterday", "First day"]);

    const first = await list({}, { cursor: null, numItems: 3 });
    const second = await list(
      {},
      { cursor: first.continueCursor, numItems: 3 }
    );
    expect(first.page).toHaveLength(3);
    expect(second.page.map(({ title }) => title)).toEqual(["Too old"]);
    expect(second.isDone).toBe(true);
  });

  test("counts open incidents and those of the period", async () => {
    const { addIncident, member, organizationId } = await setup();
    await addIncident({ startedAt: NOW - 200 * DAY_MS });
    await addIncident({
      startedAt: NOW - 120 * DAY_MS,
      status: "identified",
    });
    await addIncident({ startedAt: NOW - 3 * DAY_MS });
    await addIncident({ status: "investigating" });

    expect(
      await member.query(api.status.incidents.getIncidentCounts, {
        days: 90,
        organizationId,
      })
    ).toEqual({ active: 2, inPeriod: 2, isCapped: false, resolvedInPeriod: 1 });
  });

  test("is for the team only", async () => {
    const { organizationId, outsider, t } = await setup();
    const args = { organizationId, paginationOpts: FIRST_PAGE };

    await expect(
      outsider.query(api.status.incidents.listIncidents, args)
    ).rejects.toThrow("access");
    await expect(
      t.query(api.status.incidents.listIncidents, args)
    ).rejects.toThrow();
    await expect(
      outsider.query(api.status.incidents.getIncidentCounts, {
        days: 90,
        organizationId,
      })
    ).rejects.toThrow("access");
  });
});

describe("incidents declared by hand", () => {
  test("keep their severity and stay open when a monitor recovers", async () => {
    const { list, organizationId, owner, t } = await setup();
    const monitorId = await t.run((ctx) => insertMonitor(ctx, organizationId));
    for (const severity of ["minor", "major", "critical"] as const) {
      await owner.mutation(api.status.incidents.createIncident, {
        affectedMonitorIds: [monitorId],
        message: "We are looking into it.",
        organizationId,
        severity,
        title: `A ${severity} incident`,
      });
      vi.advanceTimersByTime(1000);
    }

    await t.mutation(internal.status.healthCheck.recordCheck, {
      isUp: true,
      monitorId,
      responseTimeMs: 80,
    });

    expect((await list()).page).toMatchObject([
      { autoDetected: false, severity: "critical", status: "investigating" },
      { autoDetected: false, severity: "major", status: "investigating" },
      { autoDetected: false, severity: "minor", status: "investigating" },
    ]);
  });
});
