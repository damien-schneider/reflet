import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../../_generated/dataModel";
import { MINUTE_MS, startOfUtcDay } from "../../../shared/utc_time";

/** A check speaks for the time since the previous one, up to this many intervals. */
const MAX_INTERVALS_PER_CHECK = 2;

export interface UptimeSample {
  checkedAt: number;
  /** Start of the stretch of time this check speaks for. */
  coversSince: number;
  isSlow: boolean;
  isUp: boolean;
  monitorId: Id<"statusMonitors">;
  responseTimeMs?: number;
  underMaintenance: boolean;
}

export type UptimeDay = Omit<Doc<"statusUptimeDays">, "_creationTime" | "_id">;

export const coverageStartOf = (
  monitor: Pick<
    Doc<"statusMonitors">,
    "createdAt" | "lastCheckedAt" | "resumedAt"
  >,
  checkedAt: number,
  intervalMinutes: number
): number =>
  Math.max(
    monitor.lastCheckedAt ?? monitor.createdAt,
    monitor.resumedAt ?? 0,
    checkedAt - MAX_INTERVALS_PER_CHECK * intervalMinutes * MINUTE_MS
  );

export const emptyUptimeDay = ({
  checkedAt,
  monitorId,
}: Pick<UptimeSample, "checkedAt" | "monitorId">): UptimeDay => ({
  bucketStart: startOfUtcDay(checkedAt),
  checks: 0,
  downMs: 0,
  maintenanceChecks: 0,
  monitorId,
  responseTimeMsSum: 0,
  slowChecks: 0,
  slowMs: 0,
  troublePeriods: 0,
  upChecks: 0,
});

/** Null when the day has failures from before durations were measured. */
export const downMsOf = (day: UptimeDay): number | null =>
  day.downMs ?? (day.upChecks === day.checks ? 0 : null);

const withTroublePeriod = (
  day: UptimeDay,
  startedAt: number,
  endedAt: number
): UptimeDay => {
  const continuesLastPeriod = day.troubleEndedAt === startedAt;
  return {
    ...day,
    troubleEndedAt: endedAt,
    troublePeriods: (day.troublePeriods ?? 0) + (continuesLastPeriod ? 0 : 1),
    troubleStartedAt: day.troubleStartedAt ?? startedAt,
  };
};

const withTrouble = (day: UptimeDay, sample: UptimeSample): UptimeDay => {
  const startedAt = Math.max(sample.coversSince, day.bucketStart);
  const durationMs = sample.checkedAt - startedAt;
  const measuredMs = sample.isUp ? day.slowMs : downMsOf(day);
  if (measuredMs === undefined || measuredMs === null) {
    return day;
  }
  const longerDay = sample.isUp
    ? { ...day, slowMs: measuredMs + durationMs }
    : { ...day, downMs: measuredMs + durationMs };
  return withTroublePeriod(longerDay, startedAt, sample.checkedAt);
};

export const addSampleToDay = (
  day: UptimeDay,
  sample: UptimeSample
): UptimeDay => {
  if (sample.underMaintenance) {
    return { ...day, maintenanceChecks: (day.maintenanceChecks ?? 0) + 1 };
  }
  const isTrouble = sample.isSlow || !sample.isUp;
  const measuredDay = isTrouble ? withTrouble(day, sample) : day;
  return {
    ...measuredDay,
    checks: day.checks + 1,
    responseTimeMsSum:
      day.responseTimeMsSum + (sample.isUp ? (sample.responseTimeMs ?? 0) : 0),
    slowChecks:
      day.slowChecks === undefined
        ? undefined
        : day.slowChecks + (sample.isSlow ? 1 : 0),
    upChecks: day.upChecks + (sample.isUp ? 1 : 0),
  };
};

export const troubleValidator = v.object({
  endedAt: v.number(),
  /** False when the day had several separate spells between the two times. */
  isContinuous: v.boolean(),
  startedAt: v.number(),
});

export const troubleOf = (
  day: UptimeDay
): Infer<typeof troubleValidator> | null => {
  const { troubleEndedAt, troublePeriods, troubleStartedAt } = day;
  if (
    troubleStartedAt === undefined ||
    troubleEndedAt === undefined ||
    downMsOf(day) === null
  ) {
    return null;
  }
  return {
    endedAt: troubleEndedAt,
    isContinuous: troublePeriods === 1,
    startedAt: troubleStartedAt,
  };
};
