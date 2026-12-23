import { defineTable } from "convex/server";
import { v } from "convex/values";
import { feedbackStatus } from "../shared/validators";

export const duplicateTables = {
  duplicatePairs: defineTable({
    detectedAt: v.number(),
    feedbackIdA: v.id("feedback"),
    feedbackIdB: v.id("feedback"),
    organizationId: v.id("organizations"),
    resolvedAt: v.optional(v.number()),
    resolvedBy: v.optional(v.string()),
    similarityScore: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("rejected"),
      v.literal("merged")
    ),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_feedback_a", ["feedbackIdA"])
    .index("by_feedback_b", ["feedbackIdB"]),

  mergeHistory: defineTable({
    // Rows the merge added to the request that stays. Undo removes them.
    insertedSubscriptionIds: v.optional(v.array(v.id("feedbackSubscriptions"))),
    insertedVoteIds: v.optional(v.array(v.id("feedbackVotes"))),
    mergedAt: v.number(),
    mergedBy: v.string(),
    organizationId: v.id("organizations"),
    pairId: v.optional(v.id("duplicatePairs")),
    sourceDescription: v.string(),
    sourceFeedbackId: v.id("feedback"),
    sourceStatus: feedbackStatus,
    sourceTitle: v.string(),
    sourceVoteCount: v.number(),
    targetFeedbackId: v.id("feedback"),
    undoneAt: v.optional(v.number()),
    undoneBy: v.optional(v.string()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_source", ["sourceFeedbackId"])
    .index("by_target", ["targetFeedbackId"]),
};
