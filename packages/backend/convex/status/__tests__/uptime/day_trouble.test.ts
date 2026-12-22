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

const MINUTE = 60_000;
const DAY = "2026-12-04";
const NEXT_DAY = "2026-12-05";
const SLOW_THRESHOLD_MS = 500;
const FAST = { isUp: true, responseTimeMs: 90 };
const SLOW = { isUp: true, responseTimeMs: 900 };
const DOWN = { isUp: false };

const at = (time: string, day = DAY): number =>
  Date.parse(`${day}T${time}:00Z`);

const setup = async (monitor: Partial<Doc<"statusMonitors">> = {}) => {
  vi.setSystemTime(at("09:00"));
  const { member, organizationId, owner, t } = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const monitorId = await t.run((ctx) =>
    insertMonitor(ctx, organizationId, {
      degradedResponseTimeMs: SLOW_THRESHOLD_MS,
      ...monitor,
    })
  );
  const checkAt = async (
    timestamp: number,
    check: { checkIntervalMinutes?: number; isUp: boolean }
  ) => {
    vi.setSystemTime(timestamp);
    await t.mutation(internal.status.healthCheck.recordCheck, {
      ...check,
      monitorId,
    });
  };
  const uptime = async () => {
    const bars = await member.query(api.status.monitors.getMonitorsUptimeBars, {
      organizationId,
    });
    return bars[monitorId];
  };
  return { checkAt, monitorId, organizationId, owner, t, uptime };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("trouble recorded per day", () => {
  test("a slow spell keeps the day at 100% and says how long it lasted and when", async () => {
    const { checkAt, uptime } = await setup();
    await checkAt(at("09:05"), FAST);
    await checkAt(at("09:10"), SLOW);
    await checkAt(at("09:15"), SLOW);
    await checkAt(at("09:20"), FAST);

    expect((await uptime())?.days).toEqual([
      {
        checks: 4,
        date: DAY,
        downMs: 0,
        maintenanceChecks: 0,
        slowChecks: 2,
        slowMs: 10 * MINUTE,
        trouble: {
          endedAt: at("09:15"),
          isContinuous: true,
          startedAt: at("09:05"),
        },
        upChecks: 4,
        uptimePercentage: 100,
      },
    ]);
  });

  test("a day without trouble reports none", async () => {
    const { checkAt, uptime } = await setup();
    await checkAt(at("09:05"), FAST);

    expect((await uptime())?.days).toMatchObject([
      { downMs: 0, slowChecks: 0, slowMs: 0, trouble: null },
    ]);
  });

  test("failed checks add down time, and two separate outages are not one long one", async () => {
    const { checkAt, uptime } = await setup();
    await checkAt(at("09:05"), DOWN);
    await checkAt(at("09:10"), FAST);
    await checkAt(at("09:15"), FAST);
    await checkAt(at("09:20"), DOWN);

    expect((await uptime())?.days).toMatchObject([
      {
        checks: 4,
        downMs: 10 * MINUTE,
        slowMs: 0,
        trouble: {
          endedAt: at("09:20"),
          isContinuous: false,
          startedAt: at("09:00"),
        },
        upChecks: 2,
        uptimePercentage: 50,
      },
    ]);
  });

  test("a gap in monitoring counts for two check intervals at most", async () => {
    const { checkAt, uptime } = await setup();
    await checkAt(at("09:05"), FAST);
    await checkAt(at("12:00"), DOWN);

    expect((await uptime())?.days).toMatchObject([{ downMs: 10 * MINUTE }]);
  });

  test("the plan's slower pace, not the saved interval, bounds what a check covers", async () => {
    const { checkAt, uptime } = await setup({ checkIntervalMinutes: 1 });
    await checkAt(at("09:05"), { ...FAST, checkIntervalMinutes: 5 });
    await checkAt(at("09:10"), { ...DOWN, checkIntervalMinutes: 5 });

    expect((await uptime())?.days).toMatchObject([{ downMs: 5 * MINUTE }]);
  });

  test("an outage across midnight UTC is split, each day counting its own time", async () => {
    const { checkAt, uptime } = await setup();
    await checkAt(at("23:53"), FAST);
    await checkAt(at("23:58"), DOWN);
    await checkAt(at("00:03", NEXT_DAY), DOWN);

    expect((await uptime())?.days).toMatchObject([
      { date: DAY, downMs: 5 * MINUTE },
      {
        date: NEXT_DAY,
        downMs: 3 * MINUTE,
        trouble: {
          endedAt: at("00:03", NEXT_DAY),
          startedAt: at("00:00", NEXT_DAY),
        },
      },
    ]);
  });

  test("a monitor created today is never down for longer than it has existed", async () => {
    const { checkAt, uptime } = await setup();
    await checkAt(at("09:01"), DOWN);

    expect((await uptime())?.days).toMatchObject([
      { downMs: MINUTE, uptimePercentage: 0 },
    ]);
  });

  test("time spent paused is not down time", async () => {
    const { checkAt, monitorId, owner, uptime } = await setup();
    await checkAt(at("09:05"), FAST);
    await owner.mutation(api.status.monitors.setMonitorPaused, {
      monitorId,
      paused: true,
    });
    vi.setSystemTime(at("15:00"));
    await owner.mutation(api.status.monitors.setMonitorPaused, {
      monitorId,
      paused: false,
    });
    await checkAt(at("15:01"), DOWN);

    expect((await uptime())?.days).toMatchObject([{ downMs: MINUTE }]);
  });

  test("checks during maintenance count neither for nor against uptime", async () => {
    const { checkAt, monitorId, organizationId, owner, uptime } = await setup();
    await owner.mutation(api.status.maintenances.scheduleMaintenance, {
      affectedMonitorIds: [monitorId],
      endsAt: at("10:00"),
      organizationId,
      startsAt: at("09:00"),
      title: "Database upgrade",
    });
    await checkAt(at("09:05"), DOWN);
    await checkAt(at("09:10"), SLOW);

    expect(await uptime()).toMatchObject({
      days: [
        {
          checks: 0,
          downMs: 0,
          maintenanceChecks: 2,
          slowChecks: 0,
          trouble: null,
          uptimePercentage: null,
        },
      ],
      overallUptime: null,
    });

    await checkAt(at("10:05"), FAST);

    expect(await uptime()).toMatchObject({
      days: [{ checks: 1, maintenanceChecks: 2, uptimePercentage: 100 }],
      overallUptime: 100,
    });
  });
});

describe("days recorded before durations were measured", () => {
  const seedLegacyDay = async (upChecks: number) => {
    const seeded = await setup();
    await seeded.t.run((ctx) =>
      ctx.db.insert("statusUptimeDays", {
        bucketStart: at("00:00"),
        checks: 100,
        monitorId: seeded.monitorId,
        responseTimeMsSum: 9000,
        upChecks,
      })
    );
    return seeded;
  };

  test("a legacy day with failures has an unknown duration, even after another failure", async () => {
    const { checkAt, uptime } = await seedLegacyDay(90);

    expect((await uptime())?.days).toMatchObject([
      { downMs: null, slowChecks: null, slowMs: null, trouble: null },
    ]);

    await checkAt(at("09:05"), DOWN);

    expect((await uptime())?.days).toMatchObject([
      { checks: 101, downMs: null, trouble: null, upChecks: 90 },
    ]);
  });

  test("a legacy day without failures starts measuring at the next failed check", async () => {
    const { checkAt, uptime } = await seedLegacyDay(100);

    expect((await uptime())?.days).toMatchObject([
      { downMs: 0, slowChecks: null, slowMs: null },
    ]);

    await checkAt(at("09:05"), DOWN);

    expect((await uptime())?.days).toMatchObject([
      { downMs: 5 * MINUTE, trouble: { startedAt: at("09:00") } },
    ]);
  });
});
