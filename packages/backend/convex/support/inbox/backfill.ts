import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import { normalizeEmail } from "../../email/suppression";
import { isClosedStatus } from "./conversation_status";
import { firstReplyFields } from "./first_reply";

const PAGE_SIZE = 50;

const missingFields = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">
): Promise<Partial<Doc<"supportConversations">>> => {
  const { firstRepliedAt } = await firstReplyFields(ctx, conversation);
  const guestEmail =
    conversation.guestEmail && normalizeEmail(conversation.guestEmail);
  return {
    ...(isClosedStatus(conversation.status) &&
    conversation.closedAt === undefined
      ? // The closing date was never stored; the last change is the latest it can be.
        { closedAt: conversation.updatedAt }
      : {}),
    ...(firstRepliedAt === undefined ? {} : { firstRepliedAt }),
    ...(guestEmail === conversation.guestEmail ? {} : { guestEmail }),
  };
};

/** Safe to run again: it only fills what is missing, one page at a time. */
export const fillConversationFields = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const { continueCursor, isDone, page } = await ctx.db
      .query("supportConversations")
      .paginate({ cursor: args.cursor ?? null, numItems: PAGE_SIZE });
    for (const conversation of page) {
      const fields = await missingFields(ctx, conversation);
      if (Object.keys(fields).length > 0) {
        await ctx.db.patch(conversation._id, fields);
      }
    }
    if (!isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.support.inbox.backfill.fillConversationFields,
        { cursor: continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
