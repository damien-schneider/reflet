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
const MINUTE_MS = 60_000;

const setup = async () => {
  const { organizationId, t } = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const addMonitor = (overrides: Partial<Doc<"statusMonitors">> = {}) =>
    t.run((ctx) =>
      insertMonitor(ctx, organizationId, { createdAt: NOW, ...overrides })
    );
  const publicStatus = () =>
    t.query(api.status.publicQueries.getPublicStatus, { orgSlug: "acme" });
  return { addMonitor, organizationId, publicStatus, t };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("what visitors can read", () => {
  test("the page’s age is its latest public check, never a private or paused monitor’s", async () => {
    const { addMonitor, publicStatus } = await setup();
    await addMonitor({ createdAt: NOW - MINUTE_MS, name: "New" });
    expect((await publicStatus())?.lastCheckedAt).toBeNull();

    await addMonitor({ lastCheckedAt: NOW - 3 * MINUTE_MS });
    await addMonitor({ lastCheckedAt: NOW - 2 * MINUTE_MS, name: "Website" });
    await addMonitor({ isPublic: false, lastCheckedAt: NOW, name: "Private" });
    await addMonitor({ lastCheckedAt: NOW, name: "Old", status: "paused" });

    const status = await publicStatus();
    expect(status?.lastCheckedAt).toBe(NOW - 2 * MINUTE_MS);
    expect(
      status?.monitorGroups[0]?.monitors.map(
        ({ createdAt, lastCheckedAt, name }) => ({
          createdAt,
          lastCheckedAt,
          name,
        })
      )
    ).toEqual([
      { createdAt: NOW - MINUTE_MS, lastCheckedAt: null, name: "New" },
      { createdAt: NOW, lastCheckedAt: NOW - 3 * MINUTE_MS, name: "API" },
      { createdAt: NOW, lastCheckedAt: NOW - 2 * MINUTE_MS, name: "Website" },
    ]);
  });

  test("a slow monitor is told apart from one that started failing", async () => {
    const { addMonitor, publicStatus, t } = await setup();
    const slowId = await addMonitor({ degradedResponseTimeMs: 500 });
    const failingId = await addMonitor({ name: "Website" });
    await t.mutation(internal.status.healthCheck.recordCheck, {
      isUp: true,
      monitorId: slowId,
      responseTimeMs: 900,
    });
    await t.mutation(internal.status.healthCheck.recordCheck, {
      isUp: false,
      monitorId: failingId,
    });

    expect((await publicStatus())?.monitorGroups[0]?.monitors).toMatchObject([
      { isSlow: true, status: "degraded" },
      { isSlow: false, status: "degraded" },
    ]);
  });

  test("a service an open incident names never reads as operational", async () => {
    const { addMonitor, organizationId, publicStatus, t } = await setup();
    const checked = { lastCheckedAt: NOW };
    const named = await addMonitor(checked);
    await addMonitor({ ...checked, name: "Website" });
    const slow = await addMonitor({
      ...checked,
      name: "Search",
      status: "degraded",
    });
    const privateId = await addMonitor({ isPublic: false, name: "Private" });
    await t.run(async (ctx) => {
      for (const incident of [
        { affectedMonitorIds: [named, slow], severity: "minor" as const },
        { affectedMonitorIds: [named], severity: "critical" as const },
        { affectedMonitorIds: [privateId], severity: "critical" as const },
      ]) {
        await insertIncident(ctx, organizationId, {
          ...incident,
          status: "identified",
        });
      }
      await insertIncident(ctx, organizationId, {
        affectedMonitorIds: [slow],
        severity: "critical",
        status: "resolved",
      });
    });

    const status = await publicStatus();
    expect(status?.monitorGroups[0]?.monitors).toMatchObject([
      {
        incidentSeverity: "critical",
        isSlow: false,
        name: "API",
        status: "major_outage",
      },
      { incidentSeverity: null, name: "Website", status: "operational" },
      {
        incidentSeverity: "minor",
        isSlow: true,
        name: "Search",
        status: "degraded",
      },
    ]);
    expect(status?.overallStatus).toBe("major_outage");
  });

  test("the page and its dot follow an incident that names no service, not a private one", async () => {
    const { addMonitor, organizationId, publicStatus, t } = await setup();
    const privateId = await addMonitor({ isPublic: false, name: "Private" });
    await addMonitor({ lastCheckedAt: NOW });
    const dot = () =>
      t.query(api.status.monitors.getAggregateStatus, { organizationId });
    const declare = (affectedMonitorIds: Doc<"statusMonitors">["_id"][]) =>
      t.run((ctx) =>
        insertIncident(ctx, organizationId, {
          affectedMonitorIds,
          severity: "major",
          status: "investigating",
        })
      );

    await declare([privateId]);
    expect((await publicStatus())?.overallStatus).toBe("operational");
    expect(await dot()).toEqual({ status: "operational" });

    await declare([]);
    expect((await publicStatus())?.overallStatus).toBe("degraded");
    expect(await dot()).toEqual({ status: "degraded" });
  });

  test("an incident post counts as an update of the page, also the one that closes it", async () => {
    const { addMonitor, publicStatus, t } = await setup();
    const owner = t.withIdentity({
      sessionId: "user_owner",
      subject: "user_owner",
    });
    const monitorId = await addMonitor({
      lastCheckedAt: NOW - 30 * MINUTE_MS,
    });
    expect((await publicStatus())?.lastUpdatedAt).toBe(NOW - 30 * MINUTE_MS);

    const monitor = await t.run((ctx) => ctx.db.get(monitorId));
    if (!monitor) {
      throw new Error("The monitor is seeded");
    }
    const incidentId = await owner.mutation(
      api.status.incidents.createIncident,
      {
        affectedMonitorIds: [monitorId],
        message: "We are looking into it.",
        organizationId: monitor.organizationId,
        severity: "major",
        title: "Slow answers",
      }
    );
    const postedAt = () =>
      t.run(async (ctx) => (await ctx.db.get(incidentId))?.updatedAt);
    expect(await publicStatus()).toMatchObject({
      lastCheckedAt: NOW - 30 * MINUTE_MS,
      lastUpdatedAt: await postedAt(),
    });

    vi.setSystemTime(NOW + MINUTE_MS);
    await owner.mutation(api.status.incidents.postIncidentUpdate, {
      incidentId,
      message: "Fixed.",
      status: "resolved",
    });
    expect(await postedAt()).toBeGreaterThanOrEqual(NOW + MINUTE_MS);
    expect((await publicStatus())?.lastUpdatedAt).toBe(await postedAt());
  });

  test("incidents carry their times and only the ids of public monitors", async () => {
    const { addMonitor, organizationId, publicStatus, t } = await setup();
    const publicId = await addMonitor();
    const privateId = await addMonitor({ isPublic: false, name: "Private" });
    const affectedMonitorIds = [publicId, privateId];
    await t.run(async (ctx) => {
      await insertIncident(ctx, organizationId, {
        affectedMonitorIds,
        startedAt: NOW - 5 * MINUTE_MS,
        status: "identified",
        title: "Open",
      });
      await insertIncident(ctx, organizationId, {
        affectedMonitorIds,
        resolvedAt: NOW - 51 * MINUTE_MS,
        startedAt: NOW - 60 * MINUTE_MS,
        subscribersNotifiedCount: 128,
        title: "Past",
      });
    });

    expect((await publicStatus())?.activeIncidents).toMatchObject([
      {
        affectedMonitorIds: [publicId],
        resolvedAt: null,
        startedAt: NOW - 5 * MINUTE_MS,
        title: "Open",
      },
    ]);
    const history = await t.query(
      api.status.publicQueries.getPublicIncidentHistory,
      { orgSlug: "acme" }
    );
    expect(history).toMatchObject([
      {
        affectedMonitorIds: [publicId],
        resolvedAt: NOW - 51 * MINUTE_MS,
        startedAt: NOW - 60 * MINUTE_MS,
        title: "Past",
      },
    ]);
    expect(Object.keys(history[0] ?? {})).not.toContain(
      "subscribersNotifiedCount"
    );
  });

  test("a private workspace shows nothing to visitors", async () => {
    const { addMonitor, organizationId, publicStatus, t } = await setup();
    await addMonitor({ lastCheckedAt: NOW });
    await t.run((ctx) => ctx.db.patch(organizationId, { isPublic: false }));

    expect(await publicStatus()).toBeNull();
    expect(
      await t.query(api.status.publicQueries.getPublicIncidentHistory, {
        orgSlug: "acme",
      })
    ).toEqual([]);
  });
});
