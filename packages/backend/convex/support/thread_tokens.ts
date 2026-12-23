import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { randomSecretHex } from "../shared/hmac";

const THREAD_TOKEN_BYTES = 16;

export const findConversationIdByThreadToken = async (
  ctx: QueryCtx,
  token: string
): Promise<Id<"supportConversations"> | null> => {
  const row = await ctx.db
    .query("supportThreadTokens")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  return row?.conversationId ?? null;
};

const findThreadTokenRow = async (
  ctx: QueryCtx,
  conversationId: Id<"supportConversations">
): Promise<Doc<"supportThreadTokens"> | null> =>
  await ctx.db
    .query("supportThreadTokens")
    .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
    .unique();

export const findThreadToken = async (
  ctx: QueryCtx,
  conversationId: Id<"supportConversations">
): Promise<string | null> =>
  (await findThreadTokenRow(ctx, conversationId))?.token ?? null;

export const ensureThreadToken = async (
  ctx: MutationCtx,
  conversationId: Id<"supportConversations">
): Promise<string> => {
  const existing = await findThreadToken(ctx, conversationId);
  if (existing) {
    return existing;
  }
  const token = randomSecretHex(THREAD_TOKEN_BYTES);
  await ctx.db.insert("supportThreadTokens", { conversationId, token });
  return token;
};

/** The old inbox holds the thread link, so the link ends with that address. */
export const replaceGuestEmail = async (
  ctx: MutationCtx,
  conversation: Doc<"supportConversations">,
  email: string
): Promise<void> => {
  if (email === conversation.guestEmail) {
    return;
  }
  await ctx.db.patch(conversation._id, {
    customerNoticeSentAt: undefined,
    guestEmail: email,
  });
  const link = await findThreadTokenRow(ctx, conversation._id);
  if (link) {
    await ctx.db.delete(link._id);
  }
};
