import { ConvexError, v } from "convex/values";
import { mutation } from "../../_generated/server";
import { normalizeEmail } from "../../email/suppression";
import { MAX_EMAIL_LENGTH } from "../../shared/constants";
import { rateLimiter } from "../../shared/rate_limits";
import { isValidEmail } from "../../shared/validators";
import { requireConversationAdmin } from "../access";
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
    const { conversation } = await requireConversationAdmin(
      ctx,
      args.conversationId,
      "change a customer’s email"
    );
    const { organizationId } = conversation;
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
    const isTriedAgain = await resendLastReply(
      ctx,
      conversation._id,
      didNotArrive
    );
    // Confirming an address only emails what nobody read in the chat.
    const goesOut = !confirmationRequired || conversation.userUnreadCount > 0;
    return { confirmationRequired, retriesLastReply: isTriedAgain && goesOut };
  },
  returns: v.object({
    confirmationRequired: v.boolean(),
    retriesLastReply: v.boolean(),
  }),
});
