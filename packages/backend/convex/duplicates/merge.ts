import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { requestCard } from "../feedback/rows/request_card";
import { requireOrgAdmin, requireOrgMember } from "../shared/access";
import { goneError } from "../shared/gone";
import { cardReader, stayReason } from "./compare";
import { mergeFeedbackInto } from "./merge_feedback";
import {
  undoableMerge,
  undoableUntil,
  undoMergeOf,
} from "./merging/undo_merge";
import { pendingPairs, staying } from "./pairs";

const MAX_PENDING = 100;
const MAX_HISTORY = 50;

/** Requests that look alike, the closest ones first, then the most wanted. */
export const getPendingDuplicates = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const open = (await pendingPairs(ctx, args.organizationId))
      .sort(
        (x, y) =>
          y.pair.similarityScore - x.pair.similarityScore ||
          y.a.voteCount + y.b.voteCount - (x.a.voteCount + x.b.voteCount)
      )
      .slice(0, MAX_PENDING);

    const cardOf = await cardReader(ctx, args.organizationId);
    return await Promise.all(
      open.map(async ({ a, b, pair }) => {
        const { because, stays } = staying(a, b);
        return {
          _id: pair._id,
          detectedAt: pair.detectedAt,
          feedbackA: await cardOf(a),
          feedbackB: await cardOf(b),
          similarityScore: pair.similarityScore,
          suggestion: { because, stays: stays._id },
        };
      })
    );
  },
  returns: v.array(
    v.object({
      _id: v.id("duplicatePairs"),
      detectedAt: v.number(),
      feedbackA: requestCard,
      feedbackB: requestCard,
      similarityScore: v.number(),
      suggestion: v.object({
        because: stayReason,
        stays: v.id("feedback"),
      }),
    })
  ),
});

/** The pair, for a member of its organization, unless a merge settled it. */
async function requireOpenPair(
  ctx: MutationCtx,
  pairId: Id<"duplicatePairs">
): Promise<{ pair: Doc<"duplicatePairs">; userId: string }> {
  const pair = await ctx.db.get(pairId);
  if (!pair) {
    throw new ConvexError(
      "These two requests aren’t in the list anymore. Reload the page."
    );
  }
  const { user } = await requireOrgMember(ctx, pair.organizationId);
  if (pair.status === "merged") {
    throw new ConvexError("These two are merged already.");
  }
  return { pair, userId: user._id };
}

/** "reject" is "Not the same": the pair leaves the queue and stays away. */
export const resolveDuplicate = mutation({
  args: {
    action: v.union(v.literal("confirm"), v.literal("reject")),
    pairId: v.id("duplicatePairs"),
  },
  handler: async (ctx, args) => {
    const { pair, userId } = await requireOpenPair(ctx, args.pairId);
    await ctx.db.patch(pair._id, {
      resolvedAt: Date.now(),
      resolvedBy: userId,
      status: args.action === "confirm" ? "confirmed" : "rejected",
    });
    return null;
  },
  returns: v.null(),
});

/** Takes "Not the same" back: the pair is in the queue again. */
export const reopenDuplicate = mutation({
  args: { pairId: v.id("duplicatePairs") },
  handler: async (ctx, args) => {
    const { pair } = await requireOpenPair(ctx, args.pairId);
    await ctx.db.patch(pair._id, {
      resolvedAt: undefined,
      resolvedBy: undefined,
      status: "pending",
    });
    return null;
  },
  returns: v.null(),
});

/** Merge `source` into `target`. Pass the result to `undoMerge` to split them. */
export const mergeFeedback = mutation({
  args: {
    pairId: v.optional(v.id("duplicatePairs")),
    sourceFeedbackId: v.id("feedback"),
    targetFeedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    const source = await ctx.db.get(args.sourceFeedbackId);
    if (!source) {
      throw goneError("request");
    }
    const { user } = await requireOrgAdmin(
      ctx,
      source.organizationId,
      "merge feedback"
    );
    return await mergeFeedbackInto(ctx, {
      ...args,
      mergedBy: user._id,
      organizationId: source.organizationId,
    });
  },
  returns: v.id("mergeHistory"),
});

/** For 24 hours, and only while no later merge went into the same request. */
export const undoMerge = mutation({
  args: { mergeId: v.id("mergeHistory") },
  handler: async (ctx, args) => {
    const merge = await ctx.db.get(args.mergeId);
    if (!merge) {
      throw goneError("merge");
    }
    const { user } = await requireOrgAdmin(
      ctx,
      merge.organizationId,
      "undo a merge"
    );
    await undoMergeOf(ctx, merge, user._id);
    return null;
  },
  returns: v.null(),
});

export const getMergeHistory = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const { isAdmin } = await requireOrgMember(ctx, args.organizationId);

    const history = await ctx.db
      .query("mergeHistory")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .take(MAX_HISTORY);

    return await Promise.all(
      history.map(async (merge) => {
        const target = await ctx.db.get(merge.targetFeedbackId);
        return {
          _id: merge._id,
          canUndo: isAdmin && (await undoableMerge(ctx, merge)) !== null,
          mergedAt: merge.mergedAt,
          sourceFeedbackId: merge.sourceFeedbackId,
          sourceTitle: merge.sourceTitle,
          sourceVoteCount: merge.sourceVoteCount,
          targetFeedbackId: merge.targetFeedbackId,
          targetTitle: target?.title ?? null,
          undoableUntil: undoableUntil(merge),
          undoneAt: merge.undoneAt ?? null,
        };
      })
    );
  },
  returns: v.array(
    v.object({
      _id: v.id("mergeHistory"),
      canUndo: v.boolean(),
      mergedAt: v.number(),
      sourceFeedbackId: v.id("feedback"),
      sourceTitle: v.string(),
      sourceVoteCount: v.number(),
      targetFeedbackId: v.id("feedback"),
      targetTitle: v.union(v.string(), v.null()),
      undoableUntil: v.union(v.number(), v.null()),
      undoneAt: v.union(v.number(), v.null()),
    })
  ),
});
