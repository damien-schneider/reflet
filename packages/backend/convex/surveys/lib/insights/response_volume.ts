import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import type { CappedCount } from "../../../shared/capped_count";
import { countUpTo } from "../../../shared/capped_count";
import { firstOfLastUtcDays } from "../../../shared/utc_time";

const DAYS_IN_WEEK = 7;
const MAX_COUNTED_PER_WEEK = 2000;

/** Whole UTC days, today included; null when a week has too many responses to count. */
export const weekOverWeekValidator = v.union(
  v.object({ last7Days: v.number(), previous7Days: v.number() }),
  v.null()
);

const countStartedBetween = (
  ctx: QueryCtx,
  surveyId: Id<"surveys">,
  { cap, from, until }: { cap: number; from: number; until: number }
): Promise<CappedCount> =>
  countUpTo(
    ctx.db
      .query("surveyResponses")
      .withIndex("by_survey_started", (q) =>
        q.eq("surveyId", surveyId).gte("startedAt", from).lt("startedAt", until)
      ),
    cap
  );

export const countLast7Days = (
  ctx: QueryCtx,
  surveyId: Id<"surveys">,
  cap: number
): Promise<CappedCount> =>
  countStartedBetween(ctx, surveyId, {
    cap,
    from: firstOfLastUtcDays(DAYS_IN_WEEK),
    until: Number.POSITIVE_INFINITY,
  });

export const loadWeekOverWeek = async (
  ctx: QueryCtx,
  surveyId: Id<"surveys">
): Promise<Infer<typeof weekOverWeekValidator>> => {
  const last = await countLast7Days(ctx, surveyId, MAX_COUNTED_PER_WEEK);
  const previous = await countStartedBetween(ctx, surveyId, {
    cap: MAX_COUNTED_PER_WEEK,
    from: firstOfLastUtcDays(2 * DAYS_IN_WEEK),
    until: firstOfLastUtcDays(DAYS_IN_WEEK),
  });
  return last.isCapped || previous.isCapped
    ? null
    : { last7Days: last.count, previous7Days: previous.count };
};

export const loadFirstResponseAt = async (
  ctx: QueryCtx,
  surveyId: Id<"surveys">,
  since: number
): Promise<number | null> => {
  const first = await ctx.db
    .query("surveyResponses")
    .withIndex("by_survey_started", (q) =>
      q.eq("surveyId", surveyId).gte("startedAt", since)
    )
    .first();
  return first?.startedAt ?? null;
};
