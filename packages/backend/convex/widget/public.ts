import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { normalizeEmail } from "../email/suppression";
import { getEffectiveBranding } from "../organizations/branding";
import {
  MAX_EMAIL_LENGTH,
  MAX_URL_LENGTH,
  MAX_USER_AGENT_LENGTH,
  MAX_VISITOR_ID_LENGTH,
} from "../shared/constants";
import { rateLimiter } from "../shared/rate_limits";
import {
  isValidEmail,
  supportMessageSenderType,
  validateInputLength,
  widgetPosition,
} from "../shared/validators";
import {
  appendCustomerMessage,
  createCustomerConversation,
  newGuestCustomer,
  requireMessageBody,
} from "../support/conversation_writes";
import { requestContactConfirmation } from "../support/email/contacts";
import { markConversationRead } from "../support/inbox/read_state";
import { messageViews } from "../support/thread/message_views";
import { replaceGuestEmail } from "../support/thread_tokens";
import { messageUpload, requireMessageFiles } from "../support/uploads/files";
import {
  findActiveWidget,
  findVisitorConversation,
  findVisitorThread,
  visitorArgs,
  visitorKey,
} from "./visitor_thread";

export const getConfig = query({
  args: {
    widgetId: v.string(),
  },
  handler: async (ctx, args) => {
    const widget = await findActiveWidget(ctx, args.widgetId);
    if (!widget) {
      return null;
    }

    const settings = await ctx.db
      .query("widgetSettings")
      .withIndex("by_widget", (q) => q.eq("widgetId", widget._id))
      .unique();

    if (!settings) {
      return null;
    }

    const org = await ctx.db.get(widget.organizationId);
    // With support turned off there is no inbox to answer, so the chat stays hidden.
    if (!org?.supportEnabled) {
      return null;
    }

    const { hideBranding } = await getEffectiveBranding(ctx, org);

    return {
      autoOpen: settings.autoOpen,
      greetingMessage: settings.greetingMessage,
      hideBranding,
      organizationLogo: org.logo,
      organizationName: org.name,
      position: settings.position,
      primaryColor: settings.primaryColor,
      showLauncher: settings.showLauncher,
      welcomeMessage: settings.welcomeMessage,
      widgetId: args.widgetId,
      zIndex: settings.zIndex,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      autoOpen: v.boolean(),
      greetingMessage: v.optional(v.string()),
      hideBranding: v.boolean(),
      organizationLogo: v.optional(v.string()),
      organizationName: v.string(),
      position: widgetPosition,
      primaryColor: v.string(),
      showLauncher: v.boolean(),
      welcomeMessage: v.string(),
      widgetId: v.string(),
      zIndex: v.number(),
    })
  ),
});

const MAX_LOCALE_LENGTH = 64;

const conversationMetadataValidator = v.object({
  language: v.optional(v.string()),
  referrer: v.optional(v.string()),
  timeZone: v.optional(v.string()),
  url: v.optional(v.string()),
  userAgent: v.optional(v.string()),
});

function clipMetadata(
  metadata: Infer<typeof conversationMetadataValidator>
): Infer<typeof conversationMetadataValidator> {
  return {
    language: metadata.language?.slice(0, MAX_LOCALE_LENGTH),
    referrer: metadata.referrer?.slice(0, MAX_URL_LENGTH),
    timeZone: metadata.timeZone?.slice(0, MAX_LOCALE_LENGTH),
    url: metadata.url?.slice(0, MAX_URL_LENGTH),
    userAgent: metadata.userAgent?.slice(0, MAX_USER_AGENT_LENGTH),
  };
}

export const getConversation = query({
  args: visitorArgs,
  handler: async (ctx, args) => {
    const conversation = await findVisitorConversation(ctx, args);
    return conversation
      ? {
          conversationId: conversation._id,
          guestEmail: conversation.guestEmail,
        }
      : null;
  },
  returns: v.union(
    v.null(),
    v.object({
      conversationId: v.id("supportConversations"),
      guestEmail: v.optional(v.string()),
    })
  ),
});

/** What it throws is read by a visitor of the site, not by the team. */
const requireOpenChat = async (
  ctx: MutationCtx,
  widgetId: string
): Promise<Doc<"widgets">> => {
  const widget = await findActiveWidget(ctx, widgetId);
  const organization = widget && (await ctx.db.get(widget.organizationId));
  if (!(widget && organization?.supportEnabled)) {
    throw new ConvexError(
      "This chat is closed right now. Reach the team another way."
    );
  }
  return widget;
};

export const sendMessage = mutation({
  args: {
    ...visitorArgs,
    attachments: v.optional(v.array(messageUpload)),
    body: v.string(),
    metadata: v.optional(conversationMetadataValidator),
  },
  handler: async (ctx, args) => {
    validateInputLength(args.visitorId, MAX_VISITOR_ID_LENGTH, "Visitor ID");
    if (!args.visitorId) {
      throw new ConvexError("Send a visitor ID with the message.");
    }
    const files = await requireMessageFiles(ctx, args.attachments);
    const body = requireMessageBody(args.body, files);

    const widget = await requireOpenChat(ctx, args.widgetId);

    const rateLimitKey = visitorKey(widget, args.visitorId);
    await rateLimiter.limit(ctx, "widgetMessagePerVisitor", {
      key: rateLimitKey,
      throws: true,
    });
    await rateLimiter.limit(ctx, "widgetMessagePerWidget", {
      key: widget._id,
      throws: true,
    });

    const now = Date.now();
    const metadata = args.metadata && clipMetadata(args.metadata);
    const message = { body, files, now, pageUrl: metadata?.url };
    const thread = await findVisitorThread(ctx, widget, args.visitorId);

    if (thread) {
      const messageId = await appendCustomerMessage(ctx, thread.conversation, {
        ...message,
        countsAsActivity: true,
      });
      await ctx.db.patch(thread.widgetConversation._id, {
        lastSeenAt: now,
        metadata: metadata ?? thread.widgetConversation.metadata,
      });
      return { conversationId: thread.conversation._id, messageId };
    }

    await rateLimiter.limit(ctx, "widgetConversationPerVisitor", {
      key: rateLimitKey,
      throws: true,
    });
    await rateLimiter.limit(ctx, "widgetConversationPerWidget", {
      key: widget._id,
      throws: true,
    });

    const { conversationId, messageId } = await createCustomerConversation(
      ctx,
      {
        ...message,
        customer: newGuestCustomer(),
        organizationId: widget.organizationId,
      }
    );

    await ctx.db.insert("widgetConversations", {
      conversationId,
      createdAt: now,
      lastSeenAt: now,
      metadata,
      visitorId: args.visitorId,
      widgetId: widget._id,
    });

    return { conversationId, messageId };
  },
  returns: v.object({
    conversationId: v.id("supportConversations"),
    messageId: v.id("supportMessages"),
  }),
});

export const listMessages = query({
  args: visitorArgs,
  handler: async (ctx, args) => {
    const conversation = await findVisitorConversation(ctx, args);
    if (!conversation) {
      return [];
    }

    const messages = await messageViews(ctx, conversation, {
      access: {
        isAdmin: false,
        isOwner: true,
        viewerId: conversation.userId,
      },
    });

    return messages.map((message) => {
      const fromTeam = message.senderType === "admin";
      return {
        attachments: message.attachments.map(
          ({ contentType, filename, size, url }) => ({
            contentType,
            filename,
            size,
            url,
          })
        ),
        body: message.body,
        createdAt: message.createdAt,
        id: message._id,
        isOwnMessage: message.isOwnMessage,
        senderAvatar: fromTeam ? message.sender?.image : undefined,
        senderName: fromTeam ? message.sender?.name : undefined,
        senderType: message.senderType,
      };
    });
  },
  returns: v.array(
    v.object({
      attachments: v.array(
        v.object({
          contentType: v.string(),
          filename: v.string(),
          size: v.number(),
          url: v.union(v.string(), v.null()),
        })
      ),
      body: v.string(),
      createdAt: v.number(),
      id: v.id("supportMessages"),
      isOwnMessage: v.boolean(),
      senderAvatar: v.optional(v.string()),
      senderName: v.optional(v.string()),
      senderType: supportMessageSenderType,
    })
  ),
});

export const setEmail = mutation({
  args: { ...visitorArgs, email: v.string() },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    if (email.length > MAX_EMAIL_LENGTH || !isValidEmail(email)) {
      throw new ConvexError("Enter a valid email address.");
    }
    const conversation = await findVisitorConversation(ctx, args);
    if (!conversation) {
      throw new ConvexError("Send a message before you add your email.");
    }
    await rateLimiter.limit(ctx, "widgetEmailChangePerConversation", {
      key: conversation._id,
      throws: true,
    });
    await replaceGuestEmail(ctx, conversation, email);
    return await requestContactConfirmation(ctx, {
      email,
      organizationId: conversation.organizationId,
    });
  },
  returns: v.object({ confirmationRequired: v.boolean() }),
});

export const markMessagesAsRead = mutation({
  args: visitorArgs,
  handler: async (ctx, args) => {
    const conversation = await findVisitorConversation(ctx, args);
    if (!conversation) {
      return false;
    }

    await markConversationRead(ctx, conversation._id, "customer");

    return true;
  },
  returns: v.boolean(),
});

export const getUnreadCount = query({
  args: visitorArgs,
  handler: async (ctx, args) => {
    const conversation = await findVisitorConversation(ctx, args);
    return conversation?.userUnreadCount ?? 0;
  },
  returns: v.number(),
});
