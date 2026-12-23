/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import { setupTest } from "../../../test.helpers";
import {
  insertMonitor,
  STATUS_TEST_USERS,
  setupStatusTest,
} from "../status_seed.fixture";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const MINUTE_MS = 60_000;

const setup = async () => {
  const { member, organizationId, outsider, t } = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const monitorId = await t.run((ctx) =>
    insertMonitor(ctx, organizationId, { degradedResponseTimeMs: 500 })
  );
  const record = async (
    minute: number,
    probe: {
      errorMessage?: string;
      isUp: boolean;
      responseTimeMs?: number;
      statusCode?: number;
    }
  ) => {
    vi.setSystemTime(NOW + minute * MINUTE_MS);
    await t.mutation(internal.status.healthCheck.recordCheck, {
      ...probe,
      monitorId,
    });
  };
  return { member, monitorId, organizationId, outsider, record, t };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("recent checks", () => {
  test("list the newest checks first and say why each one failed", async () => {
    const { member, monitorId, record } = await setup();
    await record(0, { isUp: true, responseTimeMs: 80, statusCode: 200 });
    await record(5, { isUp: true, responseTimeMs: 900, statusCode: 200 });
    await record(10, { isUp: false, responseTimeMs: 60, statusCode: 503 });
    await record(15, { errorMessage: "Timed out", isUp: false });

    const checks = await member.query(api.status.monitors.listRecentChecks, {
      monitorId,
    });

    expect(checks).toMatchObject([
      {
        checkedAt: NOW + 15 * MINUTE_MS,
        failureReason: "Timed out",
        isUp: false,
        responseTimeMs: null,
        statusCode: null,
      },
      { failureReason: "Returned status 503", isUp: false, statusCode: 503 },
      { failureReason: null, isSlow: true, isUp: true, responseTimeMs: 900 },
      {
        failureReason: null,
        isSlow: false,
        isUp: true,
        underMaintenance: false,
      },
    ]);
  });

  test("return at most 100 checks", async () => {
    const { member, monitorId, organizationId, t } = await setup();
    await t.run(async (ctx) => {
      for (let check = 0; check < 120; check++) {
        await ctx.db.insert("statusChecks", {
          checkedAt: NOW - check * MINUTE_MS,
          isUp: true,
          monitorId,
          organizationId,
        });
      }
    });
    const countFor = async (limit?: number) => {
      const checks = await member.query(api.status.monitors.listRecentChecks, {
        limit,
        monitorId,
      });
      return checks.length;
    };

    expect(await countFor()).toBe(20);
    expect(await countFor(5)).toBe(5);
    expect(await countFor(1000)).toBe(100);
  });

  test("are none once the monitor is deleted", async () => {
    const { member, monitorId, t } = await setup();
    await t.run((ctx) => ctx.db.delete(monitorId));
    expect(
      await member.query(api.status.monitors.listRecentChecks, { monitorId })
    ).toEqual([]);
  });

  test("are for the monitor’s team only", async () => {
    const { monitorId, outsider, t } = await setup();

    await expect(
      outsider.query(api.status.monitors.listRecentChecks, { monitorId })
    ).rejects.toThrow("access");
    await expect(
      t.query(api.status.monitors.listRecentChecks, { monitorId })
    ).rejects.toThrow();
  });
});
