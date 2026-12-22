import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

export const visitorArgs = {
  visitorId: v.string(),
  widgetId: v.string(),
};

export const findActiveWidget = async (ctx: QueryCtx, widgetId: string) => {
  const widget = await ctx.db
    .query("widgets")
    .withIndex("by_widget_id", (q) => q.eq("widgetId", widgetId))
    .unique();
  return widget?.isActive ? widget : null;
};

export const visitorKey = (widget: Doc<"widgets">, visitorId: string): string =>
  `${widget._id}:${visitorId}`;

export const findVisitorThread = async (
  ctx: QueryCtx,
  widget: Doc<"widgets">,
  visitorId: string
) => {
  const widgetConversation = await ctx.db
    .query("widgetConversations")
    .withIndex("by_widget_visitor", (q) =>
      q.eq("widgetId", widget._id).eq("visitorId", visitorId)
    )
    .unique();
  if (!widgetConversation) {
    return null;
  }
  const conversation = await ctx.db.get(widgetConversation.conversationId);
  return conversation ? { conversation, widgetConversation } : null;
};

export const findVisitorConversation = async (
  ctx: QueryCtx,
  args: { visitorId: string; widgetId: string }
) => {
  const widget = await findActiveWidget(ctx, args.widgetId);
  if (!widget) {
    return null;
  }
  const thread = await findVisitorThread(ctx, widget, args.visitorId);
  return thread?.conversation ?? null;
};
