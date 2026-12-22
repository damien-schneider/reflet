import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireAuthUser } from "../shared/access";
import { memberRole } from "../shared/validators";

const membershipDoc = v.object({
  _creationTime: v.number(),
  _id: v.id("organizationMembers"),
  createdAt: v.number(),
  organizationId: v.id("organizations"),
  role: memberRole,
  userId: v.string(),
});

const memberWithUser = v.object({
  ...membershipDoc.fields,
  user: v.union(
    v.null(),
    v.object({
      email: v.union(v.string(), v.null()),
      image: v.union(v.string(), v.null()),
      name: v.union(v.string(), v.null()),
    })
  ),
});

/** Detaches what a departing member held in the org: their GitHub links and dashboard team-access sessions. */
const releaseMemberAccess = async (
  ctx: MutationCtx,
  member: Doc<"organizationMembers">
): Promise<void> => {
  const githubConnections = await ctx.db
    .query("githubConnections")
    .withIndex("by_organization", (q) =>
      q.eq("organizationId", member.organizationId)
    )
    .collect();
  for (const connection of githubConnections) {
    if (connection.linkedByUserId === member.userId) {
      await ctx.db.patch(connection._id, {
        status: "owner_left",
        updatedAt: Date.now(),
      });
    }
  }

  const teamAccessTokens = await ctx.db
    .query("teamAccessTokens")
    .withIndex("by_user", (q) => q.eq("userId", member.userId))
    .collect();
  for (const token of teamAccessTokens) {
    if (token.organizationId === member.organizationId) {
      await ctx.db.delete(token._id);
    }
  }
};

/**
 * List all members of an organization
 */
export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }

    // Verify user is a member of this org
    const membership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", args.organizationId).eq("userId", user._id)
      )
      .unique();

    if (!membership) {
      return [];
    }

    // Get all members
    const members = await ctx.db
      .query("organizationMembers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    // Fetch user details for each member from Better Auth
    const membersWithUserInfo = await Promise.all(
      members.map(async (member) => {
        // Get user info from Better Auth
        const userData = await authComponent.getAnyUserById(ctx, member.userId);

        return {
          ...member,
          user: userData
            ? {
                email: userData.email ?? null,
                image: userData.image ?? null,
                name: userData.name ?? null,
              }
            : null,
        };
      })
    );

    return membersWithUserInfo;
  },
  returns: v.array(memberWithUser),
});

/**
 * Get current user's membership in an organization
 */
export const getMembership = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return null;
    }

    const membership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", args.organizationId).eq("userId", user._id)
      )
      .unique();

    return membership;
  },
  returns: v.union(membershipDoc, v.null()),
});
/**
 * Remove a member from the organization
 */
export const remove = mutation({
  args: {
    memberId: v.id("organizationMembers"),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    // Get the membership to remove
    const memberToRemove = await ctx.db.get(args.memberId);
    if (!memberToRemove) {
      throw new ConvexError("Member not found");
    }

    if (memberToRemove.organizationId !== args.organizationId) {
      throw new ConvexError("Member does not belong to this organization");
    }

    // Check current user's permission
    const currentMembership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", args.organizationId).eq("userId", user._id)
      )
      .unique();

    if (!currentMembership) {
      throw new ConvexError("You are not a member of this organization");
    }

    const isLeaving = memberToRemove.userId === user._id;

    // Only the owner can remove admins; an admin may still leave on their own
    if (
      memberToRemove.role === "admin" &&
      currentMembership.role !== "owner" &&
      !isLeaving
    ) {
      throw new ConvexError("Only the owner can remove admins");
    }

    // Cannot remove owner
    if (memberToRemove.role === "owner") {
      throw new ConvexError("Cannot remove the owner");
    }

    // Members can only remove themselves
    if (currentMembership.role === "member" && !isLeaving) {
      throw new ConvexError("You don't have permission to remove members");
    }

    await releaseMemberAccess(ctx, memberToRemove);

    await ctx.db.delete(args.memberId);
    return true;
  },
  returns: v.boolean(),
});

/**
 * Update a member's role
 */
export const updateRole = mutation({
  args: {
    memberId: v.id("organizationMembers"),
    role: v.union(v.literal("admin"), v.literal("member")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const memberToUpdate = await ctx.db.get(args.memberId);
    if (!memberToUpdate) {
      throw new ConvexError("Member not found");
    }

    // Cannot change owner's role
    if (memberToUpdate.role === "owner") {
      throw new ConvexError("Cannot change the owner's role");
    }

    // Check current user's permission
    const currentMembership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q
          .eq("organizationId", memberToUpdate.organizationId)
          .eq("userId", user._id)
      )
      .unique();

    if (!currentMembership) {
      throw new ConvexError("You are not a member of this organization");
    }

    // Only owner can change roles to/from admin
    if (
      (memberToUpdate.role === "admin" || args.role === "admin") &&
      currentMembership.role !== "owner"
    ) {
      throw new ConvexError("Only the owner can manage admin roles");
    }

    // Admins can only change members to members (no-op)
    if (currentMembership.role === "admin" && args.role === "admin") {
      throw new ConvexError("Only the owner can promote members to admin");
    }

    await ctx.db.patch(args.memberId, { role: args.role });
    return true;
  },
  returns: v.boolean(),
});
