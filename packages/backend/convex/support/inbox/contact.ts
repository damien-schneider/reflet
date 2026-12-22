import { ConvexError, v } from "convex/values";
import { mutation } from "../../_generated/server";
import { normalizeEmail } from "../../email/suppression";
import { requireOrgAdmin } from "../../shared/access";
import { MAX_EMAIL_LENGTH } from "../../shared/constants";
import { rateLimiter } from "../../shared/rate_limits";
import { isValidEmail } from "../../shared/validators";
import { requestContactConfirmation } from "../email/contacts";
import { didNotArrive, resendLastReply } from "../email/held_replies";
import { replaceGuestEmail } from "../thread_tokens";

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
    await requireOrgAdmin(ctx, organizationId, "change a customer’s email");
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

    await replaceGuestEmail(ctx, conversation, email);
    // Saving the same address again asks for the reply again, notice or not.
    await ctx.db.patch(conversation._id, { customerNoticeSentAt: undefined });
    const { confirmationRequired } = await requestContactConfirmation(ctx, {
      email,
      organizationId,
    });
    const retriesLastReply = await resendLastReply(
      ctx,
      conversation._id,
      didNotArrive
    );
    return { confirmationRequired, retriesLastReply };
  },
  returns: v.object({
    confirmationRequired: v.boolean(),
    retriesLastReply: v.boolean(),
  }),
});
