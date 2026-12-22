import type { Infer } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { publicName } from "../../people/public_name";
import type { ConversationAccess } from "../access";
import { attachmentViewsByMessage } from "../attachments";
import { describeMessageEmail } from "../email/message_email";
import { resolveMessageSenders } from "../people";
import type {
  SupportMessageSender,
  supportMessageWithSender,
} from "../validators";

const CUSTOMER_SENDER_ID = "customer";

/** Longer conversations load their older messages with `before`. */
export const MESSAGE_PAGE_SIZE = 500;

export const readRecentMessages = async (
  ctx: QueryCtx,
  conversationId: Id<"supportConversations">,
  before = Number.POSITIVE_INFINITY
): Promise<Doc<"supportMessages">[]> => {
  const newestFirst = await ctx.db
    .query("supportMessages")
    .withIndex("by_conversation_created", (q) =>
      q.eq("conversationId", conversationId).lt("createdAt", before)
    )
    .order("desc")
    .take(MESSAGE_PAGE_SIZE);
  return newestFirst.reverse();
};

interface SenderViews {
  idOf: (senderId: string) => string;
  profileOf: (senderId: string) => SupportMessageSender | undefined;
}

const loadSenderViews = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">,
  options: { isAdmin: boolean; senderIds: string[] }
): Promise<SenderViews> => {
  const { isAdmin, senderIds } = options;
  // a guest sender id is not a Better Auth id — looking it up throws
  const guestSenderId = conversation.guestId ? conversation.userId : undefined;
  const senders = await resolveMessageSenders(
    ctx,
    senderIds.filter((senderId) => senderId !== guestSenderId)
  );
  // the customer's sender id embeds their guest credential; only admins may see it
  const staffAliases = new Map(
    [...new Set(senderIds)]
      .filter((senderId) => senderId !== conversation.userId)
      .map((senderId, index): [string, string] => [
        senderId,
        `staff-${index + 1}`,
      ])
  );
  const idOf = (senderId: string): string =>
    isAdmin ? senderId : (staffAliases.get(senderId) ?? CUSTOMER_SENDER_ID);
  const guestSender = conversation.guestEmail
    ? { email: conversation.guestEmail, id: idOf(conversation.userId) }
    : undefined;

  return {
    idOf,
    profileOf: (senderId) => {
      const sender = senders.get(senderId);
      if (senderId === conversation.userId) {
        return sender ?? guestSender;
      }
      return isAdmin || !sender
        ? sender
        : {
            id: idOf(senderId),
            image: sender.image,
            name: publicName(sender.name),
          };
    },
  };
};

export const messageViews = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">,
  options: { access: ConversationAccess; before?: number }
): Promise<Infer<typeof supportMessageWithSender>[]> => {
  const { isAdmin, viewerId } = options.access;
  const messages = await readRecentMessages(
    ctx,
    conversation._id,
    options.before
  );
  const senders = await loadSenderViews(ctx, conversation, {
    isAdmin,
    senderIds: messages.map((message) => message.senderId),
  });
  const attachments = await attachmentViewsByMessage(ctx, conversation._id);

  return await Promise.all(
    messages.map(async (message) => ({
      _creationTime: message._creationTime,
      _id: message._id,
      attachments: attachments.get(message._id) ?? [],
      body: message.body,
      conversationId: message.conversationId,
      createdAt: message.createdAt,
      email: isAdmin ? await describeMessageEmail(ctx, message) : undefined,
      isOwnMessage: message.senderId === viewerId,
      isRead: message.isRead,
      pageUrl: isAdmin ? message.pageUrl : undefined,
      sender: senders.profileOf(message.senderId),
      senderId: senders.idOf(message.senderId),
      senderType: message.senderType,
    }))
  );
};
