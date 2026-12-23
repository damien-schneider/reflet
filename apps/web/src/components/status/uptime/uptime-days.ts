/** One UTC day as the backend counts it. Days without a check are not sent. */
export interface UptimeBucket {
  checks: number;
  /** "2026-12-04", a UTC day. */
  date: string;
  /** `null` when the day failed before durations were recorded. */
  downMs: number | null;
  maintenanceChecks: number;
  slowChecks: number | null;
  slowMs: number | null;
  trouble: { endedAt: number; isContinuous: boolean; startedAt: number } | null;
  upChecks: number;
}

export type UptimeDayKind = "down" | "maintenance" | "none" | "slow" | "up";

export interface UptimeDay {
  bucket: UptimeBucket | null;
  date: string;
  kind: UptimeDayKind;
}

export const UPTIME_WINDOWS = [7, 30, 90] as const;
export type UptimeWindow = (typeof UPTIME_WINDOWS)[number];

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
const SHORT_TROUBLE_MS = 30 * MINUTE_MS;
const LONG_TROUBLE_MS = 120 * MINUTE_MS;
const ALMOST_PERFECT = 99.99;

export const toUtcDay = (timestamp: number): string =>
  new Date(timestamp).toISOString().slice(0, 10);

/** The last `count` UTC days, oldest first, ending with `today`. */
export const lastUtcDays = (today: string, count: number): string[] => {
  const end = Date.parse(today);
  return Array.from({ length: count }, (_, index) =>
    toUtcDay(end - (count - 1 - index) * DAY_MS)
  );
};

const kindOf = (bucket: UptimeBucket | undefined): UptimeDayKind => {
  if (!bucket || (bucket.checks === 0 && bucket.maintenanceChecks === 0)) {
    return "none";
  }
  if (bucket.checks === 0) {
    return "maintenance";
  }
  if (bucket.upChecks < bucket.checks) {
    return "down";
  }
  return (bucket.slowChecks ?? 0) > 0 || (bucket.slowMs ?? 0) > 0
    ? "slow"
    : "up";
};

/** One entry per date. Days nobody checked stay empty instead of looking fine. */
export const fillUptimeDays = (
  buckets: readonly UptimeBucket[],
  dates: readonly string[]
): UptimeDay[] => {
  const byDate = new Map(buckets.map((bucket) => [bucket.date, bucket]));
  return dates.map((date) => {
    const bucket = byDate.get(date);
    return { bucket: bucket ?? null, date, kind: kindOf(bucket) };
  });
};

/** 100 only when every check passed; `null` when nothing was checked. */
export const uptimeOf = (days: readonly UptimeDay[]): number | null => {
  let checks = 0;
  let upChecks = 0;
  for (const { bucket } of days) {
    checks += bucket?.checks ?? 0;
    upChecks += bucket?.upChecks ?? 0;
  }
  if (checks === 0) {
    return null;
  }
  return upChecks === checks
    ? 100
    : Math.min((upChecks / checks) * 100, ALMOST_PERFECT);
};

/** A bad day stands taller the longer it lasted: under 30 min, up to 2 h, longer. */
export const markHeightOf = ({ bucket, kind }: UptimeDay): 4 | 12 | 18 | 24 => {
  if (kind !== "down" && kind !== "slow") {
    return 4;
  }
  const troubleMs = (bucket?.downMs ?? 0) + (bucket?.slowMs ?? 0);
  if (troubleMs < SHORT_TROUBLE_MS) {
    return 12;
  }
  return troubleMs <= LONG_TROUBLE_MS ? 18 : 24;
};
