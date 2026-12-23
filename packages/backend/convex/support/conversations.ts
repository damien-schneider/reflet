import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { normalizeEmail } from "../email/suppression";
import { MAX_SUPPORT_SUBJECT_LENGTH } from "../shared/constants";
import { goneError } from "../shared/gone";
import { rateLimiter } from "../shared/rate_limits";
import { isValidEmail, validateInputLength } from "../shared/validators";
import { resolveConversationAccess, supportCredential } from "./access";
import type { ConversationCustomer } from "./conversation_writes";
import {
  createCustomerConversation,
  GUEST_ID_PATTERN,
  requireMessageBody,
} from "./conversation_writes";
import { requestContactConfirmation } from "./email/contacts";
import type { CustomerDelivery } from "./email/delivery_policy";
import {
  customerRecipient,
  resolveCustomerDelivery,
} from "./email/delivery_policy";
import { resolveAssignedUser, resolveConversationPerson } from "./people";
import { loadLinkedRequest } from "./requests/linked_request";
import { messageUpload, requireMessageFiles } from "./uploads/files";
import type {
  SupportConversationDetail,
  SupportEmailChannel,
  SupportReplyEmail,
} from "./validators";
import {
  supportConversationDetail,
  supportCustomerConversation,
  toCustomerConversation,
} from "./validators";
import { loadVisitor } from "./visitor/visitor";

const toEmailChannel = (delivery: CustomerDelivery): SupportEmailChannel => {
  switch (delivery.kind) {
    case "full":
      return { from: delivery.from, kind: "full" };
    case "notice":
      return { kind: "notice" };
    default:
      return delivery;
  }
};

/** Says no more than "off" when it is: why is the team's business. */
const loadReplyEmail = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">
): Promise<SupportReplyEmail | undefined> => {
  const recipient = await customerRecipient(ctx, conversation);
  if (!recipient) {
    return undefined;
  }
  const delivery = await resolveCustomerDelivery(ctx, conversation);
  if (delivery.kind !== "none") {
    return { address: recipient.email, state: "on" };
  }
  return {
    address: recipient.email,
    state: delivery.reason === "unverified_contact" ? "confirm" : "off",
  };
};

const byMostRecent = (
  a: { lastMessageAt: number },
  b: { lastMessageAt: number }
) => b.lastMessageAt - a.lastMessageAt;

const MAX_CUSTOMER_CONVERSATIONS = 100;

/** Checks the shape only, for an address somebody typed or shared. */
export const resolveId = query({
  args: { id: v.string() },
  handler: (ctx, args) => ctx.db.normalizeId("supportConversations", args.id),
  returns: v.union(v.id("supportConversations"), v.null()),
});

export const listForUser = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }

    const conversations = await ctx.db
      .query("supportConversations")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", args.organizationId).eq("userId", user._id)
      )
      .order("desc")
      .take(MAX_CUSTOMER_CONVERSATIONS);

    return conversations
      .filter((c) => !c.guestId)
      .sort(byMostRecent)
      .map(toCustomerConversation);
  },
  returns: v.array(supportCustomerConversation),
});

export const listForGuest = query({
  args: {
    guestId: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const conversations = await ctx.db
      .query("supportConversations")
      .withIndex("by_guest", (q) => q.eq("guestId", args.guestId))
      .order("desc")
      .take(MAX_CUSTOMER_CONVERSATIONS);

    return conversations
      .filter((c) => c.organizationId === args.organizationId)
      .sort(byMostRecent)
      .map(toCustomerConversation);
  },
  returns: v.array(supportCustomerConversation),
});

export const getUnreadCountForUser = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return 0;
    }

    const conversations = await ctx.db
      .query("supportConversations")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", args.organizationId).eq("userId", user._id)
      )
      .order("desc")
      .take(MAX_CUSTOMER_CONVERSATIONS);

    return conversations
      .filter((c) => !c.guestId)
      .reduce((acc, conv) => acc + conv.userUnreadCount, 0);
  },
  returns: v.number(),
});

export const get = query({
  args: {
    credential: v.optional(supportCredential),
    id: v.id("supportConversations"),
  },
  handler: async (ctx, args): Promise<SupportConversationDetail | null> => {
    const conversation = await ctx.db.get(args.id);
    if (!conversation) {
      return null;
    }

    const access = await resolveConversationAccess(
      ctx,
      conversation,
      args.credential
    );
    if (!access) {
      return null;
    }

    const user = await resolveConversationPerson(ctx, conversation);
    const linkedRequest = await loadLinkedRequest(ctx, conversation, access);
    if (!access.isAdmin) {
      return {
        ...toCustomerConversation(conversation),
        isAdmin: false,
        linkedRequest,
        replyEmail: await loadReplyEmail(ctx, conversation),
        user,
      };
    }
    return {
      ...conversation,
      assignedUser: await resolveAssignedUser(ctx, conversation.assignedTo),
      emailChannel: toEmailChannel(
        await resolveCustomerDelivery(ctx, conversation)
      ),
      isAdmin: true,
      linkedRequest,
      user,
      visitor: await loadVisitor(ctx, conversation._id),
    };
  },
  returns: v.union(supportConversationDetail, v.null()),
});

export const create = mutation({
  args: {
    attachments: v.optional(v.array(messageUpload)),
    guestEmail: v.optional(v.string()),
    guestId: v.optional(v.string()),
    initialMessage: v.string(),
    organizationId: v.id("organizations"),
    subject: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const customer = resolveNewConversationCustomer(user?._id, args);

    const files = await requireMessageFiles(ctx, args.attachments);
    const body = requireMessageBody(args.initialMessage, files);
    validateInputLength(args.subject, MAX_SUPPORT_SUBJECT_LENGTH, "Subject");

    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      throw goneError("workspace");
    }
    if (!org.supportEnabled) {
      throw new ConvexError(
        "This team doesn’t answer messages here right now."
      );
    }

    await rateLimiter.limit(ctx, "supportConversationPerOrg", {
      key: args.organizationId,
      throws: true,
    });
    if (customer.kind === "guest" && customer.guestEmail) {
      await rateLimiter.limit(ctx, "supportConversationPerGuestEmail", {
        key: `${args.organizationId}:${customer.guestEmail}`,
        throws: true,
      });
    }

    const { conversationId } = await createCustomerConversation(ctx, {
      body,
      customer,
      files,
      now: Date.now(),
      organizationId: args.organizationId,
      subject: args.subject,
    });
    if (customer.kind === "guest" && customer.guestEmail) {
      await requestContactConfirmation(ctx, {
        email: customer.guestEmail,
        organizationId: args.organizationId,
      });
    }

    return conversationId;
  },
  returns: v.id("supportConversations"),
});

const resolveNewConversationCustomer = (
  userId: string | undefined,
  args: { guestEmail?: string; guestId?: string }
): ConversationCustomer => {
  if (userId) {
    return { kind: "user", userId };
  }
  if (!(args.guestEmail && isValidEmail(args.guestEmail))) {
    throw new ConvexError("Enter a valid email address.");
  }
  if (!(args.guestId && GUEST_ID_PATTERN.test(args.guestId))) {
    throw new ConvexError("Reload the page, then send your message again.");
  }
  return {
    guestEmail: normalizeEmail(args.guestEmail),
    guestId: args.guestId,
    kind: "guest",
  };
};
