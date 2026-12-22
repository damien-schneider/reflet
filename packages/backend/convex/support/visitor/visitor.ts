import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { parseUserAgent } from "./user_agent";

/** Where the customer wrote from. Only chat widget conversations have one. */
export const supportVisitor = v.object({
  browser: v.optional(v.string()),
  language: v.optional(v.string()),
  lastSeenAt: v.number(),
  os: v.optional(v.string()),
  pageUrl: v.optional(v.string()),
  referrer: v.optional(v.string()),
  timeZone: v.optional(v.string()),
});

export type SupportVisitor = Infer<typeof supportVisitor>;

export const findWidgetThread = (
  ctx: QueryCtx,
  conversationId: Id<"supportConversations">
) =>
  ctx.db
    .query("widgetConversations")
    .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
    .first();

export const loadVisitor = async (
  ctx: QueryCtx,
  conversationId: Id<"supportConversations">
): Promise<SupportVisitor | undefined> => {
  const thread = await findWidgetThread(ctx, conversationId);
  if (!thread) {
    return undefined;
  }
  const { metadata } = thread;
  return {
    ...(metadata?.userAgent ? parseUserAgent(metadata.userAgent) : {}),
    language: metadata?.language,
    lastSeenAt: thread.lastSeenAt,
    pageUrl: metadata?.url,
    referrer: metadata?.referrer,
    timeZone: metadata?.timeZone,
  };
};
