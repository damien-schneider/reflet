import type { Auth } from "convex/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalQuery } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { organizationTables } from "../organizations/tableFields";
import { getOrgMembership, isOrgAdmin } from "./membership";
import { PLATFORM_ADMIN_ISSUER } from "./platform_admin";
import { storedRow } from "./stored_row";

export type AuthUser = NonNullable<
  Awaited<ReturnType<typeof authComponent.safeGetAuthUser>>
>;

export interface OrgAccess {
  isAdmin: boolean;
  membership: Doc<"organizationMembers">;
  user: AuthUser;
}

export const requireAuthUser = async (
  ctx: Parameters<typeof authComponent.safeGetAuthUser>[0]
): Promise<AuthUser> => {
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user) {
    throw new ConvexError("You’re signed out. Sign in and try again.");
  }
  return user;
};

/** The rule for members, once their membership was looked up. */
export const requireMembership = (
  user: AuthUser,
  membership: Doc<"organizationMembers"> | null
): OrgAccess => {
  if (!membership) {
    throw new ConvexError(
      "You don’t have access to this workspace. Ask its owner to invite you."
    );
  }
  return { isAdmin: isOrgAdmin(membership.role), membership, user };
};

/** The rule for admins. `action` ends the sentence they read otherwise. */
export const requireAdminAccess = (
  access: OrgAccess,
  action: string
): OrgAccess => {
  if (!access.isAdmin) {
    throw new ConvexError(`Only admins can ${action}.`);
  }
  return access;
};

export const requireOrgMember = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<OrgAccess> => {
  const user = await requireAuthUser(ctx);
  return requireMembership(
    user,
    await getOrgMembership(ctx, organizationId, user._id)
  );
};

export const requireOrgAdmin = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  action: string
): Promise<OrgAccess> =>
  requireAdminAccess(await requireOrgMember(ctx, organizationId), action);

/** Membership lookup for actions, which have no database handle of their own. */
export const membershipForUser = internalQuery({
  args: {
    organizationId: v.id("organizations"),
    userId: v.string(),
  },
  handler: async (ctx, args) =>
    await getOrgMembership(ctx, args.organizationId, args.userId),
  returns: v.union(
    v.null(),
    storedRow("organizationMembers", organizationTables.organizationMembers)
  ),
});

/** For a query that shows less, or nothing, to people outside the workspace. */
export const viewerMembership = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizationMembers"> | null> => {
  const user = await authComponent.safeGetAuthUser(ctx);
  return user ? await getOrgMembership(ctx, organizationId, user._id) : null;
};

export const isOrgMemberViewer = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<boolean> => (await viewerMembership(ctx, organizationId)) !== null;

export const isOrgAdminViewer = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<boolean> =>
  isOrgAdmin((await viewerMembership(ctx, organizationId))?.role);

export const assertSuperAdmin = async (ctx: { auth: Auth }): Promise<void> => {
  const identity = await ctx.auth.getUserIdentity();
  if (identity?.issuer !== PLATFORM_ADMIN_ISSUER) {
    throw new ConvexError("Not authorized");
  }
};
