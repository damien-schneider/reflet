import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { getOrgTier } from "../billing/org_subscription";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { memberRole } from "../shared/validators";
import { countWaitingConversations } from "../support/inbox/summary";
import { getEffectiveBranding } from "./branding";
import {
  getPortalAppearance,
  portalAppearanceValidator,
} from "./portal_appearance";
import { findOrganizationBySlug } from "./slug_history";
import { organizationTables } from "./tableFields";
import { countPendingReviews } from "./waiting";

const MAX_WORKSPACES = 100;
const MAX_COUNTED_MEMBERS = 200;

const organizationFields = organizationTables.organizations.validator.fields;

/**
 * How far the first visit is, for the admins of a workspace that has one.
 * Read `first_visit.getSetup` only while this is not null.
 */
const setupStage = v.union(
  /** Nobody answered or skipped the first question yet. */
  v.literal("welcome"),
  /** Getting started was not put away yet. */
  v.literal("checklist"),
  v.null()
);

const toSetupStage = ({
  firstVisit,
}: Doc<"organizations">): Infer<typeof setupStage> => {
  if (!firstVisit) {
    return null;
  }
  if (!(firstVisit.completedAt || firstVisit.skippedAt)) {
    return "welcome";
  }
  return firstVisit.checklistDismissedAt ? null : "checklist";
};

/**
 * A workspace as its own members see it in menus. Billing ids and domain
 * tokens stay on the server.
 */
const workspaceRow = v.object({
  _creationTime: v.number(),
  _id: v.id("organizations"),
  changelogSettings: organizationFields.changelogSettings,
  feedbackSettings: organizationFields.feedbackSettings,
  hideBranding: organizationFields.hideBranding,
  isPublic: organizationFields.isPublic,
  logo: organizationFields.logo,
  /** Stops at 200. */
  memberCount: v.number(),
  name: organizationFields.name,
  /** From the subscription itself; `subscriptionTier` is a stored copy. */
  plan: organizationFields.subscriptionTier,
  primaryColor: organizationFields.primaryColor,
  role: memberRole,
  setup: setupStage,
  slug: organizationFields.slug,
  subscriptionTier: organizationFields.subscriptionTier,
  supportEnabled: organizationFields.supportEnabled,
  /** Only admins can act on these. Each count stops at 100. */
  waiting: v.union(
    v.object({ conversations: v.number(), reviews: v.number() }),
    v.null()
  ),
});

type WorkspaceRow = Infer<typeof workspaceRow>;

/** What a page needs to know about the workspace it belongs to. */
export type MemberOrganization = Omit<
  WorkspaceRow,
  "memberCount" | "plan" | "setup" | "waiting"
>;

const countMembers = async (
  ctx: QueryCtx,
  organizationId: Doc<"organizations">["_id"]
): Promise<number> => {
  const members = await ctx.db
    .query("organizationMembers")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_COUNTED_MEMBERS);
  return members.length;
};

const toWorkspaceRow = async (
  ctx: QueryCtx,
  org: Doc<"organizations">,
  role: WorkspaceRow["role"]
): Promise<WorkspaceRow> => ({
  _creationTime: org._creationTime,
  _id: org._id,
  changelogSettings: org.changelogSettings,
  feedbackSettings: org.feedbackSettings,
  hideBranding: org.hideBranding,
  isPublic: org.isPublic,
  logo: org.logo,
  memberCount: await countMembers(ctx, org._id),
  name: org.name,
  plan: await getOrgTier(ctx, org._id),
  primaryColor: org.primaryColor,
  role,
  setup: isOrgAdmin(role) ? toSetupStage(org) : null,
  slug: org.slug,
  subscriptionTier: org.subscriptionTier,
  supportEnabled: org.supportEnabled,
  waiting: isOrgAdmin(role)
    ? {
        conversations: await countWaitingConversations(ctx, org._id),
        reviews: await countPendingReviews(ctx, org._id),
      }
    : null,
});

export const list = query({
  args: {},
  handler: async (ctx): Promise<WorkspaceRow[]> => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }
    const memberships = await ctx.db
      .query("organizationMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(MAX_WORKSPACES);
    const organizations = await Promise.all(
      memberships.map(async ({ organizationId, role }) => {
        const org = await ctx.db.get(organizationId);
        return org ? await toWorkspaceRow(ctx, org, role) : null;
      })
    );
    return organizations.filter((org) => org !== null);
  },
  returns: v.array(workspaceRow),
});

export const publicOrganizationValidator = v.object({
  _creationTime: v.number(),
  _id: v.id("organizations"),
  feedbackSettings: organizationFields.feedbackSettings,
  hideBranding: organizationFields.hideBranding,
  isPublic: organizationFields.isPublic,
  logo: organizationFields.logo,
  name: organizationFields.name,
  portal: portalAppearanceValidator,
  primaryColor: organizationFields.primaryColor,
  slug: organizationFields.slug,
  supportEnabled: organizationFields.supportEnabled,
});

export type PublicOrganization = Infer<typeof publicOrganizationValidator>;

export const toPublicOrganization = async (
  ctx: QueryCtx,
  org: Doc<"organizations">
): Promise<PublicOrganization> => ({
  _creationTime: org._creationTime,
  _id: org._id,
  feedbackSettings: org.feedbackSettings,
  isPublic: org.isPublic,
  logo: org.logo,
  name: org.name,
  portal: await getPortalAppearance(ctx, org),
  slug: org.slug,
  supportEnabled: org.supportEnabled,
  ...(await getEffectiveBranding(ctx, org)),
});

const viewOrganization = async (ctx: QueryCtx, org: Doc<"organizations">) => {
  const user = await authComponent.safeGetAuthUser(ctx);
  const membership = user
    ? await getOrgMembership(ctx, org._id, user._id)
    : null;
  if (membership) {
    // Members see the board as visitors do; settings edit the saved color.
    return {
      ...org,
      ...(await getEffectiveBranding(ctx, org)),
      portal: await getPortalAppearance(ctx, org),
      role: membership.role,
      savedPrimaryColor: org.primaryColor,
    };
  }
  if (org.isPublic) {
    return { ...(await toPublicOrganization(ctx, org)), role: null };
  }
  return null;
};

const organizationViewValidator = v.union(
  v.null(),
  v.object({
    ...organizationFields,
    _creationTime: v.number(),
    _id: v.id("organizations"),
    portal: portalAppearanceValidator,
    role: memberRole,
    savedPrimaryColor: v.optional(v.string()),
  }),
  v.object({ ...publicOrganizationValidator.fields, role: v.null() })
);

export const get = query({
  args: { id: v.id("organizations") },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.id);
    return org ? await viewOrganization(ctx, org) : null;
  },
  returns: organizationViewValidator,
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const org = await findOrganizationBySlug(ctx, args.slug);
    return org ? await viewOrganization(ctx, org) : null;
  },
  returns: organizationViewValidator,
});
