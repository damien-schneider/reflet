import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { requireAuthUser } from "../shared/access";
import { rateLimiter } from "../shared/rate_limits";
import { validateInputLength } from "../shared/validators";
import {
  requireConversationAccess,
  resolveConversationAccess,
  supportCredential,
} from "./access";
import {
  appendCustomerMessage,
  messagePreview,
  requireMessageBody,
} from "./conversation_writes";
import { scheduleCustomerDelivery } from "./customer_delivery";
import { requestContactConfirmationOnce } from "./email/contacts";
import { statusFields } from "./inbox/conversation_status";
import { firstReplyFields } from "./inbox/first_reply";
import { markConversationRead } from "./inbox/read_state";
import { messageViews, readRecentMessages } from "./thread/message_views";
import type { MessageFile } from "./uploads/files";
import {
  attachMessageFiles,
  messageUpload,
  requireMessageFiles,
} from "./uploads/files";
import {
  supportMessageReactions,
  supportMessageWithSender,
} from "./validators";

const MAX_REACTION_EMOJI_LENGTH = 16;

export const list = query({
  args: {
    before: v.optional(v.number()),
    conversationId: v.id("supportConversations"),
    credential: v.optional(supportCredential),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      return [];
    }
    const access = await resolveConversationAccess(
      ctx,
      conversation,
      args.credential
    );
    return access
      ? await messageViews(ctx, conversation, { access, before: args.before })
      : [];
  },
  returns: v.array(supportMessageWithSender),
});

const sendCustomerMessage = async (
  ctx: MutationCtx,
  conversation: Doc<"supportConversations">,
  message: { body: string; files: MessageFile[]; now: number }
): Promise<Id<"supportMessages">> => {
  await rateLimiter.limit(ctx, "supportCustomerMessagePerConversation", {
    key: conversation._id,
    throws: true,
  });
  const messageId = await appendCustomerMessage(ctx, conversation, {
    ...message,
    countsAsActivity: true,
  });
  if (conversation.guestId && conversation.guestEmail) {
    await requestContactConfirmationOnce(ctx, {
      email: conversation.guestEmail,
      organizationId: conversation.organizationId,
    });
  }
  return messageId;
};

const sendTeamReply = async (
  ctx: MutationCtx,
  conversation: Doc<"supportConversations">,
  message: { body: string; files: MessageFile[]; now: number; senderId: string }
): Promise<Id<"supportMessages">> => {
  const { body, files, now, senderId } = message;
  const conversationId = conversation._id;
  const messageId = await ctx.db.insert("supportMessages", {
    body,
    conversationId,
    createdAt: now,
    isRead: false,
    senderId,
    senderType: "admin",
  });
  await attachMessageFiles(ctx, { conversationId, messageId }, files);

  await ctx.db.patch(conversationId, {
    ...statusFields(conversation, "awaiting_reply", now),
    ...(await firstReplyFields(ctx, conversation)),
    lastMessageAt: now,
    lastMessagePreview: messagePreview(body, files),
    updatedAt: now,
    userUnreadCount: conversation.userUnreadCount + 1,
  });
  await scheduleCustomerDelivery(ctx, conversation, messageId);
  return messageId;
};

export const send = mutation({
  args: {
    attachments: v.optional(v.array(messageUpload)),
    body: v.string(),
    conversationId: v.id("supportConversations"),
    credential: v.optional(supportCredential),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    const { isAdmin, isOwner, viewerId } = await requireConversationAccess(
      ctx,
      conversation,
      args.credential
    );

    const files = await requireMessageFiles(ctx, args.attachments);
    const body = requireMessageBody(args.body, files);
    const now = Date.now();

    return !isAdmin || isOwner
      ? await sendCustomerMessage(ctx, conversation, { body, files, now })
      : await sendTeamReply(ctx, conversation, {
          body,
          files,
          now,
          senderId: viewerId,
        });
  },
  returns: v.id("supportMessages"),
});

export const markAsRead = mutation({
  args: {
    conversationId: v.id("supportConversations"),
    credential: v.optional(supportCredential),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    const { isOwner } = await requireConversationAccess(
      ctx,
      conversation,
      args.credential
    );
    await markConversationRead(
      ctx,
      conversation._id,
      isOwner ? "customer" : "team"
    );

    return null;
  },
  returns: v.null(),
});

const requireMessageAccess = async (
  ctx: MutationCtx,
  messageId: Doc<"supportMessages">["_id"]
) => {
  const message = await ctx.db.get(messageId);
  if (!message) {
    throw new Error("Message not found");
  }

  const conversation = await ctx.db.get(message.conversationId);
  if (!conversation) {
    throw new Error("Conversation not found");
  }

  await requireConversationAccess(ctx, conversation);
  return message;
};

export const addReaction = mutation({
  args: {
    emoji: v.string(),
    messageId: v.id("supportMessages"),
  },
  handler: async (ctx, args) => {
    if (!args.emoji) {
      throw new Error("Emoji is required");
    }
    validateInputLength(args.emoji, MAX_REACTION_EMOJI_LENGTH, "Emoji");
    const user = await requireAuthUser(ctx);
    await requireMessageAccess(ctx, args.messageId);

    const existingReaction = await ctx.db
      .query("messageReactions")
      .withIndex("by_message_user", (q) =>
        q.eq("messageId", args.messageId).eq("userId", user._id)
      )
      .unique();

    if (existingReaction) {
      await ctx.db.patch(existingReaction._id, {
        createdAt: Date.now(),
        emoji: args.emoji,
      });
      return null;
    }

    await ctx.db.insert("messageReactions", {
      createdAt: Date.now(),
      emoji: args.emoji,
      messageId: args.messageId,
      userId: user._id,
    });

    return null;
  },
  returns: v.null(),
});

export const removeReaction = mutation({
  args: {
    messageId: v.id("supportMessages"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    await requireMessageAccess(ctx, args.messageId);

    const existingReaction = await ctx.db
      .query("messageReactions")
      .withIndex("by_message_user", (q) =>
        q.eq("messageId", args.messageId).eq("userId", user._id)
      )
      .unique();

    if (existingReaction) {
      await ctx.db.delete(existingReaction._id);
    }

    return null;
  },
  returns: v.null(),
});

export const listReactions = query({
  args: {
    conversationId: v.id("supportConversations"),
    credential: v.optional(supportCredential),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      return [];
    }

    const access = await resolveConversationAccess(
      ctx,
      conversation,
      args.credential
    );
    if (!access) {
      return [];
    }

    const messages = await readRecentMessages(ctx, args.conversationId);

    return await Promise.all(
      messages.map(async (message) => {
        const reactions = await ctx.db
          .query("messageReactions")
          .withIndex("by_message", (q) => q.eq("messageId", message._id))
          .collect();

        const byEmoji = new Map<string, string[]>();
        for (const reaction of reactions) {
          const userIds = byEmoji.get(reaction.emoji) ?? [];
          userIds.push(reaction.userId);
          byEmoji.set(reaction.emoji, userIds);
        }

        return {
          messageId: message._id,
          reactions: [...byEmoji].map(([emoji, userIds]) => ({
            count: userIds.length,
            emoji,
            reactedByViewer: userIds.includes(access.viewerId),
          })),
        };
      })
    );
  },
  returns: v.array(supportMessageReactions),
});
