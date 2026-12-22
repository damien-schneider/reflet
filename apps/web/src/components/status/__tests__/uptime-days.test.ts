import { describe, expect, it } from "vitest";
import type { UptimeBucket } from "@/components/status/uptime/uptime-days";
import {
  fillUptimeDays,
  lastUtcDays,
  markHeightOf,
  uptimeOf,
} from "@/components/status/uptime/uptime-days";
import {
  describeTroubleTime,
  describeUptimeDay,
  formatDuration,
  formatUptime,
  formatUtcRange,
} from "@/components/status/uptime/uptime-format";
import { toQuietRuns } from "@/components/status/uptime/uptime-marks";

const MINUTE = 60_000;
const DATES = lastUtcDays("2026-03-02", 5);

const bucket = (date: string, changes: Partial<UptimeBucket> = {}) => ({
  checks: 288,
  date,
  downMs: 0,
  maintenanceChecks: 0,
  slowChecks: 0,
  slowMs: 0,
  trouble: null,
  upChecks: 288,
  ...changes,
});

const only = (changes: Partial<UptimeBucket>) => {
  const [day] = fillUptimeDays([bucket("2026-03-02", changes)], ["2026-03-02"]);
  if (!day) {
    throw new Error("No day");
  }
  return day;
};

describe("uptime days", () => {
  it("counts back whole UTC days, across a month", () => {
    expect(DATES).toEqual([
      "2026-02-26",
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
  });

  it("leaves days nobody checked empty instead of green", () => {
    const days = fillUptimeDays(
      [
        bucket("2026-02-28", { upChecks: 280 }),
        bucket("2026-03-01", { slowMs: 10 * MINUTE }),
        bucket("2026-03-02", { checks: 0, maintenanceChecks: 4, upChecks: 0 }),
      ],
      DATES
    );
    expect(days.map((day) => day.kind)).toEqual([
      "none",
      "none",
      "down",
      "slow",
      "maintenance",
    ]);
  });

  it("never rounds a bad day up to a clean record", () => {
    const days = fillUptimeDays(
      [bucket("2026-03-02", { checks: 1_000_000, upChecks: 999_999 })],
      DATES
    );
    expect(formatUptime(uptimeOf(days))).toBe("99.99%");
    expect(formatUptime(uptimeOf(fillUptimeDays([], DATES)))).toBe(
      "No checks yet"
    );
    expect(formatUptime(99.286)).toBe("99.28%");
    expect(formatUptime(100)).toBe("100%");
    expect(formatUptime(0)).toBe("0%");
  });

  it("writes two decimals, so figures line up in a column", () => {
    expect(formatUptime(99.9)).toBe("99.90%");
    expect(formatUptime(98)).toBe("98.00%");
    expect(formatUptime(99.57)).toBe("99.57%");
  });

  it("stands a day taller the longer the trouble lasted", () => {
    const heightFor = (downMs: number | null) =>
      markHeightOf(only({ downMs, upChecks: 1 }));
    expect(heightFor(null)).toBe(12);
    expect(heightFor(29 * MINUTE)).toBe(12);
    expect(heightFor(30 * MINUTE)).toBe(18);
    expect(heightFor(120 * MINUTE)).toBe(18);
    expect(heightFor(121 * MINUTE)).toBe(24);
    expect(markHeightOf(only({}))).toBe(4);
  });

  it("draws neighbouring quiet days as one run and skips the bad ones", () => {
    const days = fillUptimeDays(
      [
        bucket("2026-02-27"),
        bucket("2026-02-28"),
        bucket("2026-03-01", { upChecks: 1 }),
        bucket("2026-03-02"),
      ],
      DATES
    );
    expect(toQuietRuns(days)).toEqual([
      { end: 0, kind: "none", start: 0 },
      { end: 2, kind: "up", start: 1 },
      { end: 4, kind: "up", start: 4 },
    ]);
  });
});

describe("uptime words", () => {
  it("says about how long, because checks are minutes apart", () => {
    expect(describeUptimeDay(only({ slowMs: 9 * MINUTE }))).toBe(
      "Slow for about 9 min"
    );
    expect(
      describeUptimeDay(
        only({ downMs: 125 * MINUTE, slowMs: 5 * MINUTE, upChecks: 1 })
      )
    ).toBe("Down for about 2 h 5 min, slow for about 5 min");
    expect(describeUptimeDay(only({ downMs: null, upChecks: 1 }))).toBe(
      "Some checks failed"
    );
    expect(describeUptimeDay(only({}))).toBe("No trouble");
  });

  it("gives one range only when the trouble was one spell", () => {
    const startedAt = Date.parse("2026-03-02T09:10:00Z");
    const endedAt = Date.parse("2026-03-02T09:19:00Z");
    expect(
      describeTroubleTime(
        only({ trouble: { endedAt, isContinuous: true, startedAt } })
      )
    ).toBe("09:10 to 09:19 UTC");
    expect(
      describeTroubleTime(
        only({ trouble: { endedAt, isContinuous: false, startedAt } })
      )
    ).toBe("More than once between 09:10 and 09:19 UTC");
    expect(formatUtcRange(startedAt, endedAt)).toBe(
      "Mar 2, 09:10 to 09:19 UTC"
    );
    expect(formatUtcRange(startedAt, endedAt + 86_400_000)).toBe(
      "Mar 2, 09:10 to Mar 3, 09:19 UTC"
    );
  });

  it("writes durations people read at a glance", () => {
    expect(
      [10_000, 9 * MINUTE, 60 * MINUTE, 125 * MINUTE].map(formatDuration)
    ).toEqual(["under a minute", "9 min", "1 h", "2 h 5 min"]);
  });
});
