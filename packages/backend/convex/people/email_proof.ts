import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { normalizeEmail } from "../email/suppression";

const EMAILS_READ = 20;

/**
 * Whether a guest really owns the address on their conversation: an
 * authenticated email from it arrived in this very conversation. A confirmed
 * contact is not enough, since anybody can type that address in a new chat.
 */
export const hasProvenAddress = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">
): Promise<boolean> => {
  const address = conversation.guestEmail;
  if (!address) {
    return false;
  }
  const received = await ctx.db
    .query("supportInboundEmails")
    .withIndex("by_conversation", (q) =>
      q.eq("conversationId", conversation._id)
    )
    .take(EMAILS_READ);
  return received.some(
    ({ from, senderAuthenticated }) =>
      senderAuthenticated === true &&
      normalizeEmail(from) === normalizeEmail(address)
  );
};
