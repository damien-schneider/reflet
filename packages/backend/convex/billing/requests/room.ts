import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import { getOrgTier } from "../org_subscription";
import { PLAN_LIMITS } from "../plan_limits";
import {
  COUNTED_ON_THE_SPOT,
  countedRequests,
  countRequests,
  storedCount,
} from "./count";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const PAGE = 200;
const NEARLY_FULL = 0.8;
const isRecent = (count: Doc<"requestCounts">, limit: number): boolean => {
  const goodFor =
    count.requests < limit * NEARLY_FULL ? DAY_MS : 10 * MINUTE_MS;
  return Date.now() - count.startedAt < goodFor;
};

const startRecount = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<void> => {
  await ctx.scheduler.runAfter(0, internal.billing.requests.room.recount, {
    cursor: null,
    organizationId,
    range: 0,
    requests: 0,
  });
};

/**
 * The requests of a large plan, as counted a moment ago. When that is too long
 * ago they are counted again. A mutation that is refused can’t start that, so
 * an old count always leaves room for one.
 */
async function lastCount(
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  limit: number
): Promise<number> {
  const known = await storedCount(ctx, organizationId);
  if (known && isRecent(known, limit)) {
    return known.requests;
  }
  if (known) {
    await ctx.db.patch(known._id, { startedAt: Date.now() });
  } else {
    await ctx.db.insert("requestCounts", {
      organizationId,
      requests: 0,
      startedAt: Date.now(),
    });
  }
  await startRecount(ctx, organizationId);
  return Math.min(known?.requests ?? 0, limit - 1);
}

/** How many more requests the plan of a workspace holds. */
export async function roomForRequests(
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<number> {
  const limit = PLAN_LIMITS[await getOrgTier(ctx, organizationId)].maxFeedback;
  const count =
    limit <= COUNTED_ON_THE_SPOT
      ? await countRequests(ctx, organizationId, limit)
      : await lastCount(ctx, organizationId, limit);
  return Math.max(0, limit - count);
}

/** Counts one page and goes on in a transaction of its own. */
export const recount = internalMutation({
  args: {
    cursor: v.union(v.null(), v.string()),
    organizationId: v.id("organizations"),
    /** Which of `countedRequests` is being counted. */
    range: v.number(),
    requests: v.number(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = args;
    const range = countedRequests(ctx, organizationId)[args.range];
    if (range) {
      const page = await range.paginate({
        cursor: args.cursor,
        numItems: PAGE,
      });
      await ctx.scheduler.runAfter(0, internal.billing.requests.room.recount, {
        cursor: page.isDone ? null : page.continueCursor,
        organizationId,
        range: page.isDone ? args.range + 1 : args.range,
        requests: args.requests + page.page.length,
      });
      return null;
    }
    const known = await storedCount(ctx, organizationId);
    if (known) {
      await ctx.db.patch(known._id, { requests: args.requests });
    }
    return null;
  },
  returns: v.null(),
});

/**
 * Counts again where nobody added a request for a while: a workspace that only
 * cleans up would read its old number for ever. Small ones are counted live.
 */
export const refreshCounts = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const page = await ctx.db
      .query("requestCounts")
      .paginate({ cursor: args.cursor ?? null, numItems: PAGE });
    const stale = page.page.filter(
      (count) =>
        count.requests > COUNTED_ON_THE_SPOT &&
        !isRecent(count, PLAN_LIMITS.pro.maxFeedback)
    );
    for (const { _id, organizationId } of stale) {
      await ctx.db.patch(_id, { startedAt: Date.now() });
      await startRecount(ctx, organizationId);
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.billing.requests.room.refreshCounts,
        { cursor: page.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
