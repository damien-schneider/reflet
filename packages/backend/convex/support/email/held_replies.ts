import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { normalizeEmail } from "../../email/suppression";
import { ensureThreadToken } from "../thread_tokens";
import type { SupportReplyDelivery } from "./message_email";
import { describeReplyDelivery } from "./message_email";

/** Nobody waits on more open conversations than this with one address. */
const MAX_CONVERSATIONS = 20;

const FAILED_DELIVERIES = new Set(["bounced", "complained", "failed"]);

export const didNotArrive = (delivery: SupportReplyDelivery): boolean =>
  delivery.direction === "skipped" ||
  FAILED_DELIVERIES.has(delivery.deliveryStatus ?? "");

const waitedForTheAddress = (delivery: SupportReplyDelivery): boolean =>
  delivery.direction === "skipped" && delivery.reason === "unverified_contact";

/** Emails the team's last word again, when `shouldSend` says it never arrived. */
export const resendLastReply = async (
  ctx: MutationCtx,
  conversationId: Id<"supportConversations">,
  shouldSend: (delivery: SupportReplyDelivery) => boolean
): Promise<boolean> => {
  const lastMessage = await ctx.db
    .query("supportMessages")
    .withIndex("by_conversation_created", (q) =>
      q.eq("conversationId", conversationId)
    )
    .order("desc")
    .first();
  if (lastMessage?.senderType !== "admin") {
    return false;
  }
  const delivery = await describeReplyDelivery(ctx, lastMessage);
  if (!(delivery && shouldSend(delivery))) {
    return false;
  }
  // A corrected address ended the link that the first try had.
  await ensureThreadToken(ctx, conversationId);
  await ctx.scheduler.runAfter(
    0,
    internal.support.email.render.deliverAdminReply,
    { messageId: lastMessage._id }
  );
  return true;
};

/**
 * A team that answered before the address was confirmed is not kept waiting:
 * what they wrote last goes out now, unless it was already read in the chat.
 */
export const sendHeldReplies = async (
  ctx: MutationCtx,
  contact: Pick<Doc<"supportContacts">, "email" | "organizationId">
): Promise<void> => {
  const conversations = await ctx.db
    .query("supportConversations")
    .withIndex("by_org_guest_email", (q) =>
      q
        .eq("organizationId", contact.organizationId)
        .eq("guestEmail", normalizeEmail(contact.email))
    )
    .order("desc")
    .take(MAX_CONVERSATIONS);
  await Promise.all(
    conversations
      .filter((conversation) => conversation.userUnreadCount > 0)
      .map(({ _id }) => resendLastReply(ctx, _id, waitedForTheAddress))
  );
};
