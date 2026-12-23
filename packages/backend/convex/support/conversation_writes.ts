import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { MAX_SUPPORT_MESSAGE_LENGTH } from "../shared/constants";
import { validateInputLength } from "../shared/validators";
import { statusFields } from "./inbox/conversation_status";
import { notifyTeamOfCustomerMessage } from "./team_notifications";
import type { MessageFile } from "./uploads/files";
import { attachMessageFiles } from "./uploads/files";
import { buildMessagePreview } from "./validators";

export const GUEST_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A message needs words or a file; `files` are the ones sent along with it. */
export const requireMessageBody = (
  raw: string,
  files: MessageFile[] = []
): string => {
  const body = raw.trim();
  if (!body && files.length === 0) {
    throw new ConvexError("Write something or attach a file.");
  }
  validateInputLength(body, MAX_SUPPORT_MESSAGE_LENGTH, "Message");
  return body;
};

export const messagePreview = (
  body: string,
  files: MessageFile[] = []
): string =>
  buildMessagePreview(body || files.map((file) => file.filename).join(", "));

export type ConversationCustomer =
  | { kind: "user"; userId: string }
  | { kind: "guest"; guestEmail?: string; guestId: string };

export const newGuestCustomer = (
  guestEmail?: string
): ConversationCustomer => ({
  guestEmail,
  guestId: crypto.randomUUID(),
  kind: "guest",
});

export const customerSenderId = (customer: ConversationCustomer): string =>
  customer.kind === "user" ? customer.userId : `guest:${customer.guestId}`;

interface CustomerMessage {
  body: string;
  files?: MessageFile[];
  inboundEmailId?: Id<"supportInboundEmails">;
  now: number;
  /** The page the customer was on, known only for the chat widget. */
  pageUrl?: string;
}

const insertCustomerMessage = async (
  ctx: MutationCtx,
  conversation: Pick<Doc<"supportConversations">, "_id" | "userId">,
  message: CustomerMessage & { isRead: boolean }
): Promise<Id<"supportMessages">> => {
  const messageId = await ctx.db.insert("supportMessages", {
    body: message.body,
    conversationId: conversation._id,
    createdAt: message.now,
    inboundEmailId: message.inboundEmailId,
    isRead: message.isRead,
    pageUrl: message.pageUrl,
    senderId: conversation.userId,
    senderType: "user",
  });
  await attachMessageFiles(
    ctx,
    { conversationId: conversation._id, messageId },
    message.files ?? []
  );
  return messageId;
};

export const createCustomerConversation = async (
  ctx: MutationCtx,
  args: CustomerMessage & {
    customer: ConversationCustomer;
    organizationId: Id<"organizations">;
    subject?: string;
  }
): Promise<{
  conversationId: Id<"supportConversations">;
  messageId: Id<"supportMessages">;
}> => {
  const { customer, now } = args;
  const senderId = customerSenderId(customer);
  const guest = customer.kind === "guest" ? customer : undefined;
  const preview = messagePreview(args.body, args.files);

  const conversationId = await ctx.db.insert("supportConversations", {
    adminUnreadCount: 1,
    assignedTo: undefined,
    createdAt: now,
    guestEmail: guest?.guestEmail,
    guestId: guest?.guestId,
    lastMessageAt: now,
    lastMessagePreview: preview,
    organizationId: args.organizationId,
    status: "open",
    subject: args.subject?.trim() || undefined,
    updatedAt: now,
    userId: senderId,
    userUnreadCount: 0,
  });

  const messageId = await insertCustomerMessage(
    ctx,
    { _id: conversationId, userId: senderId },
    { ...args, isRead: false }
  );

  const conversation = await ctx.db.get(conversationId);
  if (conversation) {
    await notifyTeamOfCustomerMessage(ctx, conversation, {
      preview,
      wasUnread: false,
    });
  }

  return { conversationId, messageId };
};

export const appendCustomerMessage = async (
  ctx: MutationCtx,
  conversation: Doc<"supportConversations">,
  args: CustomerMessage & { countsAsActivity: boolean }
): Promise<Id<"supportMessages">> => {
  const { now } = args;
  const messageId = await insertCustomerMessage(ctx, conversation, {
    ...args,
    isRead: !args.countsAsActivity,
  });

  if (!args.countsAsActivity) {
    return messageId;
  }

  const preview = messagePreview(args.body, args.files);
  await ctx.db.patch(conversation._id, {
    ...statusFields(conversation, "open", now),
    adminUnreadCount: conversation.adminUnreadCount + 1,
    lastMessageAt: now,
    lastMessagePreview: preview,
    updatedAt: now,
  });
  await notifyTeamOfCustomerMessage(ctx, conversation, {
    preview,
    wasUnread: conversation.adminUnreadCount > 0,
  });

  return messageId;
};
