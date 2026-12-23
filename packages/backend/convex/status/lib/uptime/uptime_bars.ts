import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import { firstOfLastUtcDays } from "../../../shared/utc_time";
import type { UptimeDay } from "./day_trouble";
import { downMsOf, troubleOf, troubleValidator } from "./day_trouble";

export const UPTIME_HISTORY_DAYS = 90;
const HIGHEST_IMPERFECT_UPTIME = 99.99;

const nullableNumber = v.union(v.number(), v.null());

const uptimeBarValidator = v.object({
  days: v.array(
    v.object({
      checks: v.number(),
      date: v.string(),
      downMs: nullableNumber,
      maintenanceChecks: v.number(),
      slowChecks: nullableNumber,
      slowMs: nullableNumber,
      trouble: v.union(troubleValidator, v.null()),
      upChecks: v.number(),
      uptimePercentage: nullableNumber,
    })
  ),
  monitorId: v.id("statusMonitors"),
  overallUptime: nullableNumber,
  uptime: v.object({
    last30Days: nullableNumber,
    last7Days: nullableNumber,
    last90Days: nullableNumber,
  }),
});

export const uptimeBarsValidator = v.record(v.string(), uptimeBarValidator);

/** 100 only when every check passed; null when nothing was counted. */
const toPercentage = (upChecks: number, checks: number): number | null => {
  if (checks === 0) {
    return null;
  }
  if (upChecks === checks) {
    return 100;
  }
  const rounded = Math.round((upChecks / checks) * 10_000) / 100;
  return Math.min(rounded, HIGHEST_IMPERFECT_UPTIME);
};

const uptimeSince = (days: UptimeDay[], since: number): number | null => {
  const counted = days.filter((day) => day.bucketStart >= since);
  return toPercentage(
    counted.reduce((total, day) => total + day.upChecks, 0),
    counted.reduce((total, day) => total + day.checks, 0)
  );
};

const isoDateOf = (timestamp: number): string =>
  new Date(timestamp).toISOString().slice(0, "YYYY-MM-DD".length);

const loadUptimeBar = async (
  ctx: QueryCtx,
  monitorId: Id<"statusMonitors">
): Promise<Infer<typeof uptimeBarValidator>> => {
  const days = await ctx.db
    .query("statusUptimeDays")
    .withIndex("by_monitor_start", (q) =>
      q
        .eq("monitorId", monitorId)
        .gte("bucketStart", firstOfLastUtcDays(UPTIME_HISTORY_DAYS))
    )
    .take(UPTIME_HISTORY_DAYS);
  const last90Days = uptimeSince(days, firstOfLastUtcDays(UPTIME_HISTORY_DAYS));
  return {
    days: days.map((day) => ({
      checks: day.checks,
      date: isoDateOf(day.bucketStart),
      downMs: downMsOf(day),
      maintenanceChecks: day.maintenanceChecks ?? 0,
      slowChecks: day.slowChecks ?? null,
      slowMs: day.slowMs ?? null,
      trouble: troubleOf(day),
      upChecks: day.upChecks,
      uptimePercentage: toPercentage(day.upChecks, day.checks),
    })),
    monitorId,
    overallUptime: last90Days,
    uptime: {
      last30Days: uptimeSince(days, firstOfLastUtcDays(30)),
      last7Days: uptimeSince(days, firstOfLastUtcDays(7)),
      last90Days,
    },
  };
};

export const loadUptimeBarsByMonitor = async (
  ctx: QueryCtx,
  monitors: Pick<Doc<"statusMonitors">, "_id">[]
): Promise<Infer<typeof uptimeBarsValidator>> => {
  const bars = await Promise.all(
    monitors.map((monitor) => loadUptimeBar(ctx, monitor._id))
  );
  return Object.fromEntries(bars.map((bar) => [bar.monitorId, bar]));
};
