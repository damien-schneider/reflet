import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import {
  requireAuthUser,
  requireOrgAdmin,
  requireOrgMember,
} from "../shared/access";
import { feedbackStatus } from "../shared/validators";
import { isMergeable, mergeFeedbackInto } from "./merge_feedback";

export const getPendingDuplicates = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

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

export const resolveDuplicate = mutation({
  args: {
    action: v.union(v.literal("confirm"), v.literal("reject")),
    pairId: v.id("duplicatePairs"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    const pair = await ctx.db.get(args.pairId);

    if (!pair) {
      throw new Error("Duplicate pair not found");
    }

    await requireOrgMember(ctx, pair.organizationId);

    await ctx.db.patch(args.pairId, {
      resolvedAt: Date.now(),
      resolvedBy: user._id,
      status: args.action === "confirm" ? "confirmed" : "rejected",
    });

    return null;
  },
  returns: v.null(),
});

export const mergeFeedback = mutation({
  args: {
    pairId: v.optional(v.id("duplicatePairs")),
    sourceFeedbackId: v.id("feedback"),
    targetFeedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    const source = await ctx.db.get(args.sourceFeedbackId);
    if (!source) {
      throw new Error("Feedback not found");
    }
    const { user } = await requireOrgAdmin(
      ctx,
      source.organizationId,
      "merge feedback"
    );
    await mergeFeedbackInto(ctx, {
      ...args,
      mergedBy: user._id,
      organizationId: source.organizationId,
    });
    return null;
  },
  returns: v.null(),
});

export const getMergeHistory = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const history = await ctx.db
      .query("mergeHistory")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .take(50);

    return history.map((h) => ({
      _id: h._id,
      mergedAt: h.mergedAt,
      sourceTitle: h.sourceTitle,
      sourceVoteCount: h.sourceVoteCount,
      targetFeedbackId: h.targetFeedbackId,
    }));
  },
  returns: v.array(
    v.object({
      _id: v.id("mergeHistory"),
      mergedAt: v.number(),
      sourceTitle: v.string(),
      sourceVoteCount: v.number(),
      targetFeedbackId: v.id("feedback"),
    })
  ),
});
