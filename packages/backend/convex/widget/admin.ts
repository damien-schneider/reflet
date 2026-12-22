import { ConvexError, v } from "convex/values";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireOrgAdmin } from "../shared/access";
import { countUpTo } from "../shared/capped_count";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { requireWidgetAdmin } from "./admin_settings";

const WIDGET_ID_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";
const WIDGET_ID_LENGTH = 9;
const MAX_WIDGETS = 100;
/** Per live chat, and over all of them. */
const MAX_COUNTED_CONVERSATIONS = 1000;
const MAX_CONVERSATIONS_READ = 10_000;

function generateWidgetId(): string {
  let result = "";
  for (let i = 0; i < WIDGET_ID_LENGTH; i++) {
    result += WIDGET_ID_CHARS.charAt(
      Math.floor(Math.random() * WIDGET_ID_CHARS.length)
    );
  }
  return result;
}

const generateUnusedWidgetId = async (ctx: MutationCtx): Promise<string> => {
  while (true) {
    const widgetId = generateWidgetId();
    const existing = await ctx.db
      .query("widgets")
      .withIndex("by_widget_id", (q) => q.eq("widgetId", widgetId))
      .unique();
    if (!existing) {
      return widgetId;
    }
  }
};

const requireWidgetName = (name: string): string => {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new ConvexError("Give the live chat a name.");
  }
  return trimmed;
};

export const list = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }

    const membership = await getOrgMembership(
      ctx,
      args.organizationId,
      user._id
    );
    if (!isOrgAdmin(membership?.role)) {
      return [];
    }

    const widgets = await ctx.db
      .query("widgets")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .take(MAX_WIDGETS);

    const mostCounted = Math.min(
      MAX_COUNTED_CONVERSATIONS,
      Math.floor(MAX_CONVERSATIONS_READ / widgets.length)
    );
    const widgetsWithSettings = await Promise.all(
      widgets.map(async (widget) => {
        const settings = await ctx.db
          .query("widgetSettings")
          .withIndex("by_widget", (q) => q.eq("widgetId", widget._id))
          .unique();

        const { count, isCapped } = await countUpTo(
          ctx.db
            .query("widgetConversations")
            .withIndex("by_widget_visitor", (q) =>
              q.eq("widgetId", widget._id)
            ),
          mostCounted
        );

        return {
          ...widget,
          conversationCount: count,
          /** `conversationCount` stopped counting. */
          hasMoreConversations: isCapped,
          settings,
        };
      })
    );

    widgetsWithSettings.sort((a, b) => b.createdAt - a.createdAt);

    return widgetsWithSettings;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "manage widgets");
    const name = requireWidgetName(args.name);

    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      throw new ConvexError("Workspace not found");
    }

    const now = Date.now();
    const widgetId = await generateUnusedWidgetId(ctx);

    const id = await ctx.db.insert("widgets", {
      createdAt: now,
      isActive: true,
      name,
      organizationId: args.organizationId,
      updatedAt: now,
      widgetId,
    });

    await ctx.db.insert("widgetSettings", {
      autoOpen: false,
      greetingMessage: "We typically reply within a few hours",
      position: "bottom-right",
      // Matches DEFAULT_PRIMARY_COLOR in apps/web/src/lib/branding.ts.
      primaryColor: org.primaryColor ?? "#59724b",
      showLauncher: true,
      welcomeMessage: "Hi there! How can we help you?",
      widgetId: id,
      zIndex: 9999,
    });

    return { id, widgetId };
  },
  returns: v.object({ id: v.id("widgets"), widgetId: v.string() }),
});

export const update = mutation({
  args: {
    isActive: v.optional(v.boolean()),
    name: v.optional(v.string()),
    widgetId: v.id("widgets"),
  },
  handler: async (ctx, args) => {
    await requireWidgetAdmin(ctx, args.widgetId);

    await ctx.db.patch(args.widgetId, {
      updatedAt: Date.now(),
      ...(args.name === undefined
        ? {}
        : { name: requireWidgetName(args.name) }),
      ...(args.isActive === undefined ? {} : { isActive: args.isActive }),
    });

    return args.widgetId;
  },
  returns: v.id("widgets"),
});
