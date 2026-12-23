import { v } from "convex/values";
import { internalQuery, mutation, query } from "../_generated/server";
import { isOrgMemberViewer, requireOrgAdmin } from "../shared/access";
import { MAX_WIDGET_LABEL_LENGTH } from "../shared/constants";
import { goneError } from "../shared/gone";
import { validateInputLength, widgetPosition } from "../shared/validators";
import { getEffectiveBranding } from "./branding";
import { widgetLauncher, widgetPosters } from "./tableFields";
import { getWidgetConfig, widgetConfigValidator } from "./widget_config";

/** What the Widgets settings page edits. */
export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const org = (await isOrgMemberViewer(ctx, args.organizationId))
      ? await ctx.db.get(args.organizationId)
      : null;
    return org ? getWidgetConfig(org) : null;
  },
  returns: v.union(v.null(), widgetConfigValidator),
});

/** Saves the fields that are sent. */
export const update = mutation({
  args: {
    allowScreenshots: v.optional(v.boolean()),
    enabled: v.optional(v.boolean()),
    // An empty label brings back the default one.
    label: v.optional(v.string()),
    launcher: v.optional(widgetLauncher),
    organizationId: v.id("organizations"),
    position: v.optional(widgetPosition),
    showReleaseNotes: v.optional(v.boolean()),
    showRoadmap: v.optional(v.boolean()),
    whoCanPost: v.optional(widgetPosters),
  },
  handler: async (ctx, args) => {
    const { label, organizationId, ...changes } = args;
    await requireOrgAdmin(ctx, organizationId, "change the widget");
    const org = await ctx.db.get(organizationId);
    if (!org) {
      throw goneError("workspace");
    }
    const trimmedLabel = label?.trim();
    validateInputLength(trimmedLabel, MAX_WIDGET_LABEL_LENGTH, "Label");

    const saved = org.feedbackWidgetSettings ?? {};
    await ctx.db.patch(organizationId, {
      feedbackWidgetSettings: {
        ...saved,
        ...changes,
        label:
          trimmedLabel === undefined ? saved.label : trimmedLabel || undefined,
      },
    });
    return null;
  },
  returns: v.null(),
});

/**
 * What a widget may know before anybody uses it, with only a public key. It
 * answers for private organizations too, and never says who those are.
 */
export const getForPublicKey = internalQuery({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return null;
    }
    const { hideBranding, primaryColor } = await getEffectiveBranding(ctx, org);
    return {
      hideBranding,
      isPublic: org.isPublic,
      needsApproval: org.feedbackSettings?.requireApproval ?? false,
      primaryColor,
      widget: getWidgetConfig(org),
      workspace: org.isPublic
        ? { logo: org.logo, name: org.name, slug: org.slug }
        : null,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      hideBranding: v.boolean(),
      isPublic: v.boolean(),
      needsApproval: v.boolean(),
      primaryColor: v.optional(v.string()),
      widget: widgetConfigValidator,
      workspace: v.union(
        v.null(),
        v.object({
          logo: v.optional(v.string()),
          name: v.string(),
          slug: v.string(),
        })
      ),
    })
  ),
});
