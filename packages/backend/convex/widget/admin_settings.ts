import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation, mutation } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";
import { MAX_WIDGET_Z_INDEX } from "../shared/constants";
import { widgetPosition } from "../shared/validators";

const VISITORS_PER_RUN = 200;
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export const requireWidgetAdmin = async (
  ctx: MutationCtx,
  widgetId: Id<"widgets">
): Promise<Doc<"widgets">> => {
  const widget = await ctx.db.get(widgetId);
  if (!widget) {
    throw new Error("Widget not found");
  }
  await requireOrgAdmin(ctx, widget.organizationId, "manage widgets");
  return widget;
};

const parsePrimaryColor = (color: string): string => {
  const trimmed = color.trim();
  if (!HEX_COLOR.test(trimmed)) {
    throw new ConvexError(
      "Enter the primary color as a hex value, like #5c6d4f."
    );
  }
  return trimmed;
};

const parseZIndex = (zIndex: number): number => {
  if (!Number.isInteger(zIndex) || zIndex < 1 || zIndex > MAX_WIDGET_Z_INDEX) {
    throw new ConvexError(
      `Z-index must be a whole number between 1 and ${MAX_WIDGET_Z_INDEX}.`
    );
  }
  return zIndex;
};

const parseWelcomeMessage = (message: string): string => {
  const trimmed = message.trim();
  if (!trimmed) {
    throw new ConvexError("The welcome message can’t be empty.");
  }
  return trimmed;
};

const settingsChanges = v.object({
  autoOpen: v.optional(v.boolean()),
  /** An empty string removes the subtitle. */
  greetingMessage: v.optional(v.string()),
  position: v.optional(widgetPosition),
  primaryColor: v.optional(v.string()),
  showLauncher: v.optional(v.boolean()),
  welcomeMessage: v.optional(v.string()),
  zIndex: v.optional(v.number()),
});

type SettingsChanges = Infer<typeof settingsChanges>;

/** Convex `patch` deletes keys set to undefined, so only changed fields go in. */
const settingsPatch = (
  changes: SettingsChanges
): Partial<Doc<"widgetSettings">> => {
  const patch: Partial<Doc<"widgetSettings">> = {};
  if (changes.autoOpen !== undefined) {
    patch.autoOpen = changes.autoOpen;
  }
  if (changes.greetingMessage !== undefined) {
    patch.greetingMessage = changes.greetingMessage.trim() || undefined;
  }
  if (changes.position !== undefined) {
    patch.position = changes.position;
  }
  if (changes.primaryColor !== undefined) {
    patch.primaryColor = parsePrimaryColor(changes.primaryColor);
  }
  if (changes.showLauncher !== undefined) {
    patch.showLauncher = changes.showLauncher;
  }
  if (changes.welcomeMessage !== undefined) {
    patch.welcomeMessage = parseWelcomeMessage(changes.welcomeMessage);
  }
  if (changes.zIndex !== undefined) {
    patch.zIndex = parseZIndex(changes.zIndex);
  }
  return patch;
};

export const updateSettings = mutation({
  args: { ...settingsChanges.fields, widgetId: v.id("widgets") },
  handler: async (ctx, { widgetId, ...changes }) => {
    await requireWidgetAdmin(ctx, widgetId);

    const settings = await ctx.db
      .query("widgetSettings")
      .withIndex("by_widget", (q) => q.eq("widgetId", widgetId))
      .unique();
    if (!settings) {
      throw new Error("Widget settings not found");
    }

    await ctx.db.patch(settings._id, settingsPatch(changes));
    return settings._id;
  },
  returns: v.id("widgetSettings"),
});

/** The conversations themselves stay in the support inbox. */
const forgetVisitors = async (
  ctx: MutationCtx,
  widgetId: Id<"widgets">
): Promise<void> => {
  const visits = await ctx.db
    .query("widgetConversations")
    .withIndex("by_widget_visitor", (q) => q.eq("widgetId", widgetId))
    .take(VISITORS_PER_RUN);
  for (const visit of visits) {
    await ctx.db.delete(visit._id);
  }
  if (visits.length === VISITORS_PER_RUN) {
    await ctx.scheduler.runAfter(
      0,
      internal.widget.admin_settings.continueRemoval,
      { widgetId }
    );
  }
};

export const remove = mutation({
  args: {
    widgetId: v.id("widgets"),
  },
  handler: async (ctx, args) => {
    await requireWidgetAdmin(ctx, args.widgetId);

    const settings = await ctx.db
      .query("widgetSettings")
      .withIndex("by_widget", (q) => q.eq("widgetId", args.widgetId))
      .unique();

    if (settings) {
      await ctx.db.delete(settings._id);
    }

    await ctx.db.delete(args.widgetId);
    await forgetVisitors(ctx, args.widgetId);

    return true;
  },
  returns: v.boolean(),
});

export const continueRemoval = internalMutation({
  args: { widgetId: v.id("widgets") },
  handler: async (ctx, args) => {
    await forgetVisitors(ctx, args.widgetId);
    return null;
  },
  returns: v.null(),
});
