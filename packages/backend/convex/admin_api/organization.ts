import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import {
  assertPlanAllowsBranding,
  parseOrganizationName,
} from "../organizations/mutations";
import { organizationTables } from "../organizations/tableFields";
import { logVisibilityChange } from "../organizations/visibility_log";
import { API_ACTOR_ID } from "../shared/actors";
import { apiError } from "../shared/api_errors";
import { parsePrimaryColor } from "../shared/primary_color";

const orgFields = organizationTables.organizations.validator.fields;

const organizationResponse = v.object({
  changelogSettings: orgFields.changelogSettings,
  createdAt: orgFields.createdAt,
  feedbackSettings: orgFields.feedbackSettings,
  id: v.id("organizations"),
  isPublic: orgFields.isPublic,
  logo: orgFields.logo,
  name: orgFields.name,
  primaryColor: orgFields.primaryColor,
  slug: orgFields.slug,
  subscriptionStatus: orgFields.subscriptionStatus,
  subscriptionTier: orgFields.subscriptionTier,
  supportEnabled: orgFields.supportEnabled,
});

// ============================================
// ORGANIZATION QUERIES
// ============================================

export const getOrganization = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return null;
    }

    return {
      changelogSettings: org.changelogSettings,
      createdAt: org.createdAt,
      feedbackSettings: org.feedbackSettings,
      id: org._id,
      isPublic: org.isPublic,
      logo: org.logo,
      name: org.name,
      primaryColor: org.primaryColor,
      slug: org.slug,
      subscriptionStatus: org.subscriptionStatus,
      subscriptionTier: org.subscriptionTier,
      supportEnabled: org.supportEnabled,
    };
  },
  returns: v.union(organizationResponse, v.null()),
});

// ============================================
// ORGANIZATION MUTATIONS
// ============================================

export const updateOrganization = internalMutation({
  args: {
    isPublic: v.optional(v.boolean()),
    name: v.optional(v.string()),
    organizationId: v.id("organizations"),
    primaryColor: v.optional(v.string()),
    supportEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const name = parseOrganizationName(args.name);
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      throw apiError("not_found", "Workspace not found");
    }
    await assertPlanAllowsBranding(ctx, {
      id: org._id,
      primaryColor: args.primaryColor,
    });

    await logVisibilityChange(ctx, {
      actorId: API_ACTOR_ID,
      isPublic: args.isPublic,
      organization: org,
    });
    // Undefined fields would be removed by `patch`, so only set what was sent.
    await ctx.db.patch(args.organizationId, {
      ...(name !== undefined && { name }),
      ...(args.isPublic !== undefined && { isPublic: args.isPublic }),
      ...(args.primaryColor !== undefined && {
        primaryColor: parsePrimaryColor(args.primaryColor),
      }),
      ...(args.supportEnabled !== undefined && {
        supportEnabled: args.supportEnabled,
      }),
    });
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});
