import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

const MAX_MESSAGES_BEFORE_REPLY = 200;

/**
 * When the team first answered a conversation the customer started. Null for
 * a conversation the team started, and for one nobody answered yet.
 */
export const findFirstReplyAt = async (
  ctx: QueryCtx,
  conversationId: Id<"supportConversations">
): Promise<number | null> => {
  const earliest = await ctx.db
    .query("supportMessages")
    .withIndex("by_conversation_created", (q) =>
      q.eq("conversationId", conversationId)
    )
    .take(MAX_MESSAGES_BEFORE_REPLY);
  if (earliest[0]?.senderType !== "user") {
    return null;
  }
  const reply = earliest.find((message) => message.senderType === "admin");
  return reply?.createdAt ?? null;
};

/** Call after the team's message is stored. */
export const firstReplyFields = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">
): Promise<Pick<Doc<"supportConversations">, "firstRepliedAt">> =>
  conversation.firstRepliedAt === undefined
    ? {
        firstRepliedAt:
          (await findFirstReplyAt(ctx, conversation._id)) ?? undefined,
      }
    : {};
