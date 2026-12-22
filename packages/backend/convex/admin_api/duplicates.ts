import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { mergeFeedbackInto } from "../duplicates/merge_feedback";
import { isMergeable } from "../duplicates/pairs";
import { feedbackStatus } from "../shared/validators";
import { requireOwned } from "./owned_record";

export const listPendingDuplicates = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const pairs = await ctx.db
      .query("duplicatePairs")
      .withIndex("by_organization_status", (q) =>
        q.eq("organizationId", args.organizationId).eq("status", "pending")
      )
      .collect();

    const pairsWithFeedback = await Promise.all(
      pairs.map(async (pair) => {
        const feedbackA = await ctx.db.get(pair.feedbackIdA);
        const feedbackB = await ctx.db.get(pair.feedbackIdB);
        if (!(isMergeable(feedbackA) && isMergeable(feedbackB))) {
          return null;
        }
        return {
          _id: pair._id,
          detectedAt: pair.detectedAt,
          feedbackA: {
            _id: feedbackA._id,
            description: feedbackA.description.slice(0, 200),
            status: feedbackA.status,
            title: feedbackA.title,
            voteCount: feedbackA.voteCount,
          },
          feedbackB: {
            _id: feedbackB._id,
            description: feedbackB.description.slice(0, 200),
            status: feedbackB.status,
            title: feedbackB.title,
            voteCount: feedbackB.voteCount,
          },
          similarityScore: pair.similarityScore,
        };
      })
    );

    return pairsWithFeedback.filter(
      (r): r is NonNullable<typeof r> => r !== null
    );
  },
  returns: v.array(
    v.object({
      _id: v.id("duplicatePairs"),
      detectedAt: v.number(),
      feedbackA: v.object({
        _id: v.id("feedback"),
        description: v.string(),
        status: feedbackStatus,
        title: v.string(),
        voteCount: v.number(),
      }),
      feedbackB: v.object({
        _id: v.id("feedback"),
        description: v.string(),
        status: feedbackStatus,
        title: v.string(),
        voteCount: v.number(),
      }),
      similarityScore: v.number(),
    })
  ),
});

export const resolveDuplicate = internalMutation({
  args: {
    action: v.union(v.literal("confirm"), v.literal("reject")),
    organizationId: v.id("organizations"),
    pairId: v.id("duplicatePairs"),
    resolvedBy: v.string(),
  },
  handler: async (ctx, args) => {
    await requireOwned(ctx, "duplicatePairs", {
      id: args.pairId,
      organizationId: args.organizationId,
    });

    await ctx.db.patch(args.pairId, {
      resolvedAt: Date.now(),
      resolvedBy: args.resolvedBy,
      status: args.action === "confirm" ? "confirmed" : "rejected",
    });

    return null;
  },
  returns: v.null(),
});

export const mergeFeedback = internalMutation({
  args: {
    mergedBy: v.string(),
    organizationId: v.id("organizations"),
    pairId: v.optional(v.id("duplicatePairs")),
    sourceFeedbackId: v.id("feedback"),
    targetFeedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    const { organizationId } = args;
    for (const id of [args.sourceFeedbackId, args.targetFeedbackId]) {
      await requireOwned(ctx, "feedback", { id, organizationId });
    }
    if (args.pairId) {
      await requireOwned(ctx, "duplicatePairs", {
        id: args.pairId,
        organizationId,
      });
    }
    await mergeFeedbackInto(ctx, args);
    return null;
  },
  returns: v.null(),
});
