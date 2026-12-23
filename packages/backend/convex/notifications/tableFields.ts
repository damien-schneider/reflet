import { defineTable } from "convex/server";
import { v } from "convex/values";
import { notificationType } from "../shared/validators";

export const notificationTables = {
  notifications: defineTable({
    conversationId: v.optional(v.id("supportConversations")),
    createdAt: v.number(),
    feedbackId: v.optional(v.id("feedback")),
    incidentId: v.optional(v.id("statusIncidents")),
    invitationToken: v.optional(v.string()),
    isRead: v.boolean(),
    message: v.string(),
    organizationId: v.optional(v.id("organizations")),
    releaseId: v.optional(v.id("releases")),
    title: v.string(),
    type: notificationType,
    userId: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_user_read", ["userId", "isRead"])
    .index("by_feedback", ["feedbackId"]),

  pushSubscriptions: defineTable({
    auth: v.string(),
    createdAt: v.number(),
    endpoint: v.string(),
    p256dh: v.string(),
    userAgent: v.optional(v.string()),
    userId: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_endpoint", ["endpoint"]),

  userNotificationPreferences: defineTable({
    createdAt: v.number(),
    emailOnFeedbackShipped: v.optional(v.boolean()),
    emailOnInboxMessage: v.optional(v.boolean()),
    emailOnNewFeedback: v.optional(v.boolean()),
    emailOnWeeklyDigest: v.optional(v.boolean()),
    notifyOnInboxMessage: v.optional(v.boolean()),
    notifyOnIncident: v.optional(v.boolean()),
    notifyOnInvitation: v.boolean(),
    notifyOnNewComment: v.boolean(),
    notifyOnNewFeedback: v.optional(v.boolean()),
    notifyOnNewSupportMessage: v.boolean(),
    notifyOnStatusChange: v.boolean(),
    notifyOnVoteMilestone: v.boolean(),
    pushEnabled: v.boolean(),
    pushPromptDismissed: v.boolean(),
    updatedAt: v.number(),
    userId: v.string(),
  }).index("by_user", ["userId"]),
};
