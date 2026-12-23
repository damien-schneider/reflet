import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
  supportConversationStatus,
  supportMessageSenderType,
} from "../shared/validators";
import { messageOutboundEmail } from "./email/tableFields";

export const supportTables = {
  messageReactions: defineTable({
    createdAt: v.number(),
    emoji: v.string(),
    messageId: v.id("supportMessages"),
    userId: v.string(),
  })
    .index("by_message", ["messageId"])
    .index("by_user", ["userId"])
    .index("by_message_user", ["messageId", "userId"]),
  supportConversations: defineTable({
    adminUnreadCount: v.number(),
    assignedTo: v.optional(v.string()),
    // Missing on conversations closed before the date was recorded.
    closedAt: v.optional(v.number()),
    createdAt: v.number(),
    customerNoticeSentAt: v.optional(v.number()),
    // First team reply to a conversation the customer started.
    firstRepliedAt: v.optional(v.number()),
    guestEmail: v.optional(v.string()),
    guestId: v.optional(v.string()),
    lastMessageAt: v.number(),
    lastMessagePreview: v.optional(v.string()),
    linkedFeedbackId: v.optional(v.id("feedback")),
    organizationId: v.id("organizations"),
    status: supportConversationStatus,
    subject: v.optional(v.string()),
    updatedAt: v.number(),
    userId: v.string(),
    userUnreadCount: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_user", ["userId"])
    .index("by_org_user", ["organizationId", "userId"])
    .index("by_org_status", ["organizationId", "status"])
    .index("by_org_status_last_message", [
      "organizationId",
      "status",
      "lastMessageAt",
    ])
    .index("by_org_assignee_status_last_message", [
      "organizationId",
      "assignedTo",
      "status",
      "lastMessageAt",
    ])
    .index("by_org_closed", ["organizationId", "closedAt"])
    .index("by_org_first_replied", ["organizationId", "firstRepliedAt"])
    .index("by_org_guest_email", ["organizationId", "guestEmail"])
    .index("by_assigned", ["assignedTo"])
    .index("by_guest", ["guestId"])
    .searchIndex("search_subject", {
      filterFields: ["organizationId"],
      searchField: "subject",
    })
    .searchIndex("search_preview", {
      filterFields: ["organizationId"],
      searchField: "lastMessagePreview",
    })
    .searchIndex("search_guest_email", {
      filterFields: ["organizationId"],
      searchField: "guestEmail",
    }),

  supportMessages: defineTable({
    body: v.string(),
    conversationId: v.id("supportConversations"),
    createdAt: v.number(),
    inboundEmailId: v.optional(v.id("supportInboundEmails")),
    isRead: v.boolean(),
    outboundEmail: v.optional(messageOutboundEmail),
    pageUrl: v.optional(v.string()),
    senderId: v.string(),
    senderType: supportMessageSenderType,
  })
    .index("by_conversation", ["conversationId"])
    .index("by_conversation_created", ["conversationId", "createdAt"])
    .index("by_conversation_sender_read", [
      "conversationId",
      "senderType",
      "isRead",
    ]),

  // Team only. Kept out of supportMessages because the customer thread, the
  // widget, previews and outgoing email all read that table.
  supportNotes: defineTable({
    authorId: v.string(),
    body: v.string(),
    conversationId: v.id("supportConversations"),
    createdAt: v.number(),
    organizationId: v.id("organizations"),
  }).index("by_conversation_created", ["conversationId", "createdAt"]),

  // What visitors see about the team: only what an admin chose to show.
  supportProfiles: defineTable({
    hoursText: v.optional(v.string()),
    organizationId: v.id("organizations"),
    shownMemberIds: v.array(v.string()),
    updatedAt: v.number(),
  }).index("by_organization", ["organizationId"]),
};
