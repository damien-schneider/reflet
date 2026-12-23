import { defineTable } from "convex/server";
import { v } from "convex/values";
import { feedbackStatus } from "../shared/validators";

export const roadmapTables = {
  /**
   * A stage change nobody outside the team has heard about yet. Its author,
   * GitHub and webhooks are told when it settles, unless it was undone.
   */
  pendingStageMoves: defineTable({
    actorId: v.string(),
    feedbackId: v.id("feedback"),
    fromCompletedAt: v.optional(v.number()),
    fromStatus: feedbackStatus,
    fromStatusId: v.optional(v.id("organizationStatuses")),
    jobId: v.id("_scheduled_functions"),
    organizationId: v.id("organizations"),
    // Set when publishing a release moved the request.
    releaseId: v.optional(v.id("releases")),
  })
    .index("by_feedback", ["feedbackId"])
    .index("by_release", ["releaseId"]),
};
