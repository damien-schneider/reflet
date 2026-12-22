import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { describeReplyDelivery } from "../email/message_email";
import { resolveConversationPerson, resolveMessageSenders } from "../people";
import type { SupportInboxRow } from "../validators";
import { loadVisitor } from "../visitor/visitor";

const loadLastMessage = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">,
  options: { customerName?: string; viewerId: string }
): Promise<SupportInboxRow["lastMessage"]> => {
  const message = await ctx.db
    .query("supportMessages")
    .withIndex("by_conversation_created", (q) =>
      q.eq("conversationId", conversation._id)
    )
    .order("desc")
    .first();
  if (!message) {
    return undefined;
  }
  if (message.senderType === "user") {
    return {
      isRead: message.isRead,
      isViewer: false,
      senderName: options.customerName,
      senderType: "user",
    };
  }
  const senders = await resolveMessageSenders(ctx, [message.senderId]);
  return {
    delivery: await describeReplyDelivery(ctx, message),
    isRead: message.isRead,
    isViewer: message.senderId === options.viewerId,
    senderName: senders.get(message.senderId)?.name,
    senderType: "admin",
  };
};

export const toInboxRow = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">,
  viewerId: string
): Promise<SupportInboxRow> => {
  const user = await resolveConversationPerson(ctx, conversation);
  return {
    ...conversation,
    lastMessage: await loadLastMessage(ctx, conversation, {
      customerName: user?.name,
      viewerId,
    }),
    user,
    visitor: await loadVisitor(ctx, conversation._id),
  };
};
