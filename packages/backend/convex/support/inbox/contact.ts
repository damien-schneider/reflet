import { ConvexError, v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { mutation } from "../../_generated/server";
import { normalizeEmail } from "../../email/suppression";
import { requireOrgAdmin } from "../../shared/access";
import { MAX_EMAIL_LENGTH } from "../../shared/constants";
import { rateLimiter } from "../../shared/rate_limits";
import { isValidEmail } from "../../shared/validators";
import { requestContactConfirmation } from "../email/contacts";
import { describeReplyDelivery } from "../email/message_email";

const FAILED_DELIVERIES = new Set(["bounced", "complained", "failed"]);

const undeliveredLastReply = async (
  ctx: MutationCtx,
  conversation: Doc<"supportConversations">
): Promise<Doc<"supportMessages"> | null> => {
  const lastMessage = await ctx.db
    .query("supportMessages")
    .withIndex("by_conversation_created", (q) =>
      q.eq("conversationId", conversation._id)
    )
    .order("desc")
    .first();
  if (lastMessage?.senderType !== "admin") {
    return null;
  }
  const delivery = await describeReplyDelivery(ctx, lastMessage);
  const failed =
    delivery?.direction === "skipped" ||
    FAILED_DELIVERIES.has(delivery?.deliveryStatus ?? "");
  return failed ? lastMessage : null;
};

/**
 * For an address the visitor mistyped. The new one starts unconfirmed: a team
 * member can't vouch for an inbox, so replies wait until its owner confirms,
 * unless the workspace sends from its own domain.
 */
export const changeGuestEmail = mutation({
  args: {
    conversationId: v.id("supportConversations"),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }
    const { organizationId } = conversation;
    await requireOrgAdmin(ctx, organizationId, "change a customer's email");
    if (!conversation.guestId) {
      throw new ConvexError(
        "This customer has an account, so only they can change their email."
      );
    }
    const email = normalizeEmail(args.email);
    if (email.length > MAX_EMAIL_LENGTH || !isValidEmail(email)) {
      throw new ConvexError("Enter a valid email address.");
    }
    await rateLimiter.limit(ctx, "widgetEmailChangePerConversation", {
      key: conversation._id,
      throws: true,
    });

    await ctx.db.patch(conversation._id, {
      customerNoticeSentAt: undefined,
      guestEmail: email,
    });
    const { confirmationRequired } = await requestContactConfirmation(ctx, {
      email,
      organizationId,
    });
    const undelivered = await undeliveredLastReply(ctx, conversation);
    if (undelivered) {
      await ctx.scheduler.runAfter(
        0,
        internal.support.email.render.deliverAdminReply,
        { messageId: undelivered._id }
      );
    }
    return { confirmationRequired, retriesLastReply: undelivered !== null };
  },
  returns: v.object({
    confirmationRequired: v.boolean(),
    retriesLastReply: v.boolean(),
  }),
});
