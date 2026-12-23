import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import {
  isOrgMemberViewer,
  requireOrgMember,
  viewerMembership,
} from "../shared/access";
import { goneError } from "../shared/gone";
import { storedRow } from "../shared/stored_row";
import { organizationTables } from "./tableFields";

const membershipDoc = storedRow(
  "organizationMembers",
  organizationTables.organizationMembers
);

const memberWithUser = membershipDoc.extend({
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
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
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
  handler: async (ctx, args) =>
    await viewerMembership(ctx, args.organizationId),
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
    const { membership, user } = await requireOrgMember(
      ctx,
      args.organizationId
    );
    const memberToRemove = await ctx.db.get(args.memberId);
    if (memberToRemove?.organizationId !== args.organizationId) {
      throw goneError("member");
    }

    const isLeaving = memberToRemove.userId === user._id;

    // Only the owner can remove admins; an admin may still leave on their own
    if (
      memberToRemove.role === "admin" &&
      membership.role !== "owner" &&
      !isLeaving
    ) {
      throw new ConvexError("Only the owner can remove an admin.");
    }

    if (memberToRemove.role === "owner") {
      throw new ConvexError(
        isLeaving
          ? "You own this workspace. Delete it instead of leaving it."
          : "Nobody can remove the owner of a workspace."
      );
    }

    if (membership.role === "member" && !isLeaving) {
      throw new ConvexError("Only admins can remove members.");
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
    const memberToUpdate = await ctx.db.get(args.memberId);
    if (!memberToUpdate) {
      throw goneError("member");
    }
    const { membership } = await requireOrgMember(
      ctx,
      memberToUpdate.organizationId
    );
    if (membership.role !== "owner") {
      throw new ConvexError("Only the owner can change who is an admin.");
    }
    if (memberToUpdate.role === "owner") {
      throw new ConvexError("The owner of a workspace is always an admin.");
    }

    await ctx.db.patch(args.memberId, { role: args.role });
    return true;
  },
  returns: v.boolean(),
});
