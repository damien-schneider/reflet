import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import {
  DAY_MS,
  HOUR_MS,
  startOfUtcDay,
  startOfUtcHour,
} from "../shared/utc_time";
import type { UptimeSample } from "./lib/uptime/day_trouble";
import { addSampleToDay, emptyUptimeDay } from "./lib/uptime/day_trouble";
import { UPTIME_HISTORY_DAYS } from "./lib/uptime/uptime_bars";

const LATENCY_HISTORY_HOURS = 24;
const RAW_CHECK_RETENTION_MS = 2 * DAY_MS;
const DELETE_BATCH_SIZE = 500;

type BucketTable = "statusUptimeDays" | "statusUptimeHours";

const addToHour = async (
  ctx: MutationCtx,
  { checkedAt, isUp, monitorId, responseTimeMs = 0 }: UptimeSample
): Promise<void> => {
  const bucketStart = startOfUtcHour(checkedAt);
  const hour = await ctx.db
    .query("statusUptimeHours")
    .withIndex("by_monitor_start", (q) =>
      q.eq("monitorId", monitorId).eq("bucketStart", bucketStart)
    )
    .unique();
  const totals = {
    checks: (hour?.checks ?? 0) + 1,
    responseTimeMsSum:
      (hour?.responseTimeMsSum ?? 0) + (isUp ? responseTimeMs : 0),
    upChecks: (hour?.upChecks ?? 0) + (isUp ? 1 : 0),
  };
  if (hour) {
    await ctx.db.patch(hour._id, totals);
    return;
  }
  await ctx.db.insert("statusUptimeHours", {
    ...totals,
    bucketStart,
    monitorId,
  });
};

const addToDay = async (
  ctx: MutationCtx,
  sample: UptimeSample
): Promise<void> => {
  const day = await ctx.db
    .query("statusUptimeDays")
    .withIndex("by_monitor_start", (q) =>
      q
        .eq("monitorId", sample.monitorId)
        .eq("bucketStart", startOfUtcDay(sample.checkedAt))
    )
    .unique();
  if (day) {
    const { _creationTime, _id, ...totals } = day;
    await ctx.db.patch(_id, addSampleToDay(totals, sample));
    return;
  }
  await ctx.db.insert(
    "statusUptimeDays",
    addSampleToDay(emptyUptimeDay(sample), sample)
  );
};

export const recordUptimeSample = async (
  ctx: MutationCtx,
  sample: UptimeSample
): Promise<void> => {
  await addToHour(ctx, sample);
  await addToDay(ctx, sample);
};

export const loadLatencyByHour = async (
  ctx: QueryCtx,
  monitorId: Id<"statusMonitors">
) => {
  const firstHour =
    startOfUtcHour(Date.now()) - (LATENCY_HISTORY_HOURS - 1) * HOUR_MS;
  const hours = await ctx.db
    .query("statusUptimeHours")
    .withIndex("by_monitor_start", (q) =>
      q.eq("monitorId", monitorId).gte("bucketStart", firstHour)
    )
    .take(LATENCY_HISTORY_HOURS);
  return hours
    .filter((hour) => hour.upChecks > 0)
    .map((hour) => ({
      hourStart: hour.bucketStart,
      responseTimeMs: Math.round(hour.responseTimeMsSum / hour.upChecks),
    }));
};

const deleteBucketsBefore = async (
  ctx: MutationCtx,
  table: BucketTable,
  cutoff: number
): Promise<number> => {
  const expired = await ctx.db
    .query(table)
    .withIndex("by_start", (q) => q.lt("bucketStart", cutoff))
    .take(DELETE_BATCH_SIZE);
  for (const bucket of expired) {
    await ctx.db.delete(bucket._id);
  }
  return expired.length;
};

const deleteChecksBefore = async (
  ctx: MutationCtx,
  cutoff: number
): Promise<number> => {
  const expired = await ctx.db
    .query("statusChecks")
    .withIndex("by_checked_at", (q) => q.lt("checkedAt", cutoff))
    .take(DELETE_BATCH_SIZE);
  for (const check of expired) {
    await ctx.db.delete(check._id);
  }
  return expired.length;
};

export const pruneStatusHistory = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const deletedCounts = [
      await deleteChecksBefore(ctx, now - RAW_CHECK_RETENTION_MS),
      await deleteBucketsBefore(
        ctx,
        "statusUptimeHours",
        startOfUtcHour(now) - LATENCY_HISTORY_HOURS * HOUR_MS
      ),
      await deleteBucketsBefore(
        ctx,
        "statusUptimeDays",
        startOfUtcDay(now) - UPTIME_HISTORY_DAYS * DAY_MS
      ),
    ];
    if (deletedCounts.some((count) => count === DELETE_BATCH_SIZE)) {
      await ctx.scheduler.runAfter(
        0,
        internal.status.history.pruneStatusHistory,
        {}
      );
    }
    return null;
  },
  returns: v.null(),
});

const deleteMonitorRows = async (
  ctx: MutationCtx,
  table: BucketTable | "statusChecks",
  monitorId: Id<"statusMonitors">
): Promise<number> => {
  const rows =
    table === "statusChecks"
      ? await ctx.db
          .query(table)
          .withIndex("by_monitor_time", (q) => q.eq("monitorId", monitorId))
          .take(DELETE_BATCH_SIZE)
      : await ctx.db
          .query(table)
          .withIndex("by_monitor_start", (q) => q.eq("monitorId", monitorId))
          .take(DELETE_BATCH_SIZE);
  for (const row of rows) {
    await ctx.db.delete(row._id);
  }
  return rows.length;
};

export const purgeMonitorHistory = internalMutation({
  args: { monitorId: v.id("statusMonitors") },
  handler: async (ctx, args) => {
    const deletedCounts = [
      await deleteMonitorRows(ctx, "statusChecks", args.monitorId),
      await deleteMonitorRows(ctx, "statusUptimeHours", args.monitorId),
      await deleteMonitorRows(ctx, "statusUptimeDays", args.monitorId),
    ];
    if (deletedCounts.some((count) => count === DELETE_BATCH_SIZE)) {
      await ctx.scheduler.runAfter(
        0,
        internal.status.history.purgeMonitorHistory,
        args
      );
    }
    return null;
  },
  returns: v.null(),
});
