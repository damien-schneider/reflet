import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { SUPPORT_PREVIEW_LENGTH } from "../shared/constants";
import {
  supportConversationStatus,
  supportMessageSenderType,
} from "../shared/validators";
import { supportAttachmentView } from "./attachments";
import {
  supportMessageEmail,
  supportReplyDelivery,
} from "./email/message_email";
import { linkedRequest } from "./requests/linked_request";
import { supportVisitor } from "./visitor/visitor";

export const supportPersonInfo = v.object({
  email: v.string(),
  image: v.optional(v.string()),
  name: v.optional(v.string()),
});

export const supportAssignedUser = v.object({
  email: v.string(),
  id: v.string(),
  image: v.optional(v.string()),
  name: v.optional(v.string()),
});

/** What the customer may know about their conversation. Team fields stay out. */
export const supportCustomerConversation = v.object({
  _creationTime: v.number(),
  _id: v.id("supportConversations"),
  createdAt: v.number(),
  guestEmail: v.optional(v.string()),
  lastMessageAt: v.number(),
  lastMessagePreview: v.optional(v.string()),
  organizationId: v.id("organizations"),
  status: supportConversationStatus,
  subject: v.optional(v.string()),
  updatedAt: v.number(),
  userUnreadCount: v.number(),
});

export type SupportCustomerConversation = Infer<
  typeof supportCustomerConversation
>;

export const toCustomerConversation = (
  conversation: Doc<"supportConversations">
): SupportCustomerConversation => ({
  _creationTime: conversation._creationTime,
  _id: conversation._id,
  createdAt: conversation.createdAt,
  guestEmail: conversation.guestEmail,
  lastMessageAt: conversation.lastMessageAt,
  lastMessagePreview: conversation.lastMessagePreview,
  organizationId: conversation.organizationId,
  status: conversation.status,
  subject: conversation.subject,
  updatedAt: conversation.updatedAt,
  userUnreadCount: conversation.userUnreadCount,
});

const supportTeamConversation = v.object({
  ...supportCustomerConversation.fields,
  adminUnreadCount: v.number(),
  assignedTo: v.optional(v.string()),
  closedAt: v.optional(v.number()),
  customerNoticeSentAt: v.optional(v.number()),
  firstRepliedAt: v.optional(v.number()),
  guestId: v.optional(v.string()),
  linkedFeedbackId: v.optional(v.id("feedback")),
  userId: v.string(),
});

export const supportLastMessage = v.object({
  delivery: v.optional(supportReplyDelivery),
  isRead: v.boolean(),
  isViewer: v.boolean(),
  senderName: v.optional(v.string()),
  senderType: supportMessageSenderType,
});

export const supportInboxRow = v.object({
  ...supportTeamConversation.fields,
  lastMessage: v.optional(supportLastMessage),
  user: v.optional(supportPersonInfo),
  visitor: v.optional(supportVisitor),
});

export type SupportInboxRow = Infer<typeof supportInboxRow>;

export const supportEmailChannel = v.union(
  v.object({ from: v.string(), kind: v.literal("full") }),
  v.object({ kind: v.literal("notice") }),
  v.object({
    kind: v.literal("none"),
    reason: v.union(
      v.literal("no_email"),
      v.literal("suppressed"),
      v.literal("paused"),
      v.literal("unverified_contact")
    ),
  })
);

export type SupportEmailChannel = Infer<typeof supportEmailChannel>;

/** What a customer can count on: answers by email, after a confirmation, or not at all. */
export const supportReplyEmail = v.object({
  address: v.string(),
  state: v.union(v.literal("on"), v.literal("confirm"), v.literal("off")),
});

export type SupportReplyEmail = Infer<typeof supportReplyEmail>;

/** The optional team fields are present only when `isAdmin` is true. */
export const supportConversationDetail = v.object({
  ...supportTeamConversation.partial().fields,
  ...supportCustomerConversation.fields,
  assignedUser: v.optional(supportAssignedUser),
  emailChannel: v.optional(supportEmailChannel),
  isAdmin: v.boolean(),
  linkedRequest: v.optional(linkedRequest),
  /** For the customer. The team reads `emailChannel`. */
  replyEmail: v.optional(supportReplyEmail),
  user: v.optional(supportPersonInfo),
  visitor: v.optional(supportVisitor),
});

export type SupportConversationDetail = Infer<typeof supportConversationDetail>;

export const supportMessageSender = v.object({
  email: v.optional(v.string()),
  id: v.string(),
  image: v.optional(v.string()),
  name: v.optional(v.string()),
});

export type SupportMessageSender = Infer<typeof supportMessageSender>;

export const supportMessageWithSender = v.object({
  _creationTime: v.number(),
  _id: v.id("supportMessages"),
  attachments: v.array(supportAttachmentView),
  body: v.string(),
  conversationId: v.id("supportConversations"),
  createdAt: v.number(),
  email: v.optional(supportMessageEmail),
  isOwnMessage: v.boolean(),
  isRead: v.boolean(),
  pageUrl: v.optional(v.string()),
  sender: v.optional(supportMessageSender),
  senderId: v.string(),
  senderType: supportMessageSenderType,
});

export const supportMessageReactions = v.object({
  messageId: v.id("supportMessages"),
  reactions: v.array(
    v.object({
      count: v.number(),
      emoji: v.string(),
      reactedByViewer: v.boolean(),
    })
  ),
});

const WHITESPACE_RUN = /\s+/g;

export const buildMessagePreview = (body: string): string => {
  const normalized = body.replace(WHITESPACE_RUN, " ").trim();
  return normalized.length > SUPPORT_PREVIEW_LENGTH
    ? `${normalized.slice(0, SUPPORT_PREVIEW_LENGTH - 1)}…`
    : normalized;
};
