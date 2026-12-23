/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import { setupTest } from "../../../test.helpers";
import {
  insertMonitor,
  STATUS_TEST_USERS,
  setupStatusTest,
} from "../status_seed.fixture";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const TODAY = Date.parse("2026-12-14T00:00:00Z");
const DAY_MS = 86_400_000;

const setup = async (
  days: { checks: number; daysAgo: number; upChecks: number }[]
) => {
  const { member, organizationId, outsider, t } = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const monitorId = await t.run(async (ctx) => {
    const id = await insertMonitor(ctx, organizationId);
    for (const { checks, daysAgo, upChecks } of days) {
      await ctx.db.insert("statusUptimeDays", {
        bucketStart: TODAY - daysAgo * DAY_MS,
        checks,
        monitorId: id,
        responseTimeMsSum: 0,
        upChecks,
      });
    }
    return id;
  });
  const uptime = async () => {
    const bars = await member.query(api.status.monitors.getMonitorsUptimeBars, {
      organizationId,
    });
    return bars[monitorId];
  };
  return { monitorId, organizationId, outsider, t, uptime };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("uptime windows", () => {
  test("each window counts its own days, today included", async () => {
    const { uptime } = await setup([
      { checks: 100, daysAgo: 0, upChecks: 100 },
      { checks: 100, daysAgo: 6, upChecks: 100 },
      { checks: 100, daysAgo: 7, upChecks: 90 },
      { checks: 100, daysAgo: 29, upChecks: 100 },
      { checks: 100, daysAgo: 30, upChecks: 50 },
      { checks: 100, daysAgo: 89, upChecks: 100 },
      { checks: 100, daysAgo: 90, upChecks: 0 },
    ]);

    expect(await uptime()).toMatchObject({
      overallUptime: 90,
      uptime: { last30Days: 97.5, last7Days: 100, last90Days: 90 },
    });
    expect((await uptime())?.days).toHaveLength(6);
  });

  test("one failed check among many never reads as 100%", async () => {
    const { uptime } = await setup([
      { checks: 100_000, daysAgo: 0, upChecks: 99_999 },
    ]);

    expect(await uptime()).toMatchObject({
      days: [{ checks: 100_000, upChecks: 99_999, uptimePercentage: 99.99 }],
      overallUptime: 99.99,
    });
  });

  test("a window without checks has no uptime", async () => {
    const { uptime } = await setup([{ checks: 10, daysAgo: 40, upChecks: 10 }]);

    expect((await uptime())?.uptime).toEqual({
      last30Days: null,
      last7Days: null,
      last90Days: 100,
    });
  });

  test("keeps team uptime away from outsiders and private monitors off the public page", async () => {
    const { monitorId, organizationId, outsider, t } = await setup([
      { checks: 10, daysAgo: 0, upChecks: 10 },
    ]);
    await t.run((ctx) => ctx.db.patch(monitorId, { isPublic: false }));

    await expect(
      outsider.query(api.status.monitors.getMonitorsUptimeBars, {
        organizationId,
      })
    ).rejects.toThrow("access");
    expect(
      await t.query(api.status.publicQueries.getPublicUptimeBars, {
        orgSlug: "acme",
      })
    ).toEqual({});
  });
});
