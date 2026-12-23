import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { inviteToOrganization } from "../organizations/invitations";
import { organizationTables } from "../organizations/tableFields";
import { API_ACTOR_ID } from "../shared/actors";
import { apiError } from "../shared/api_errors";
import { requireOwned } from "./owned_record";

const memberFields = organizationTables.organizationMembers.validator.fields;
const invitationFields = organizationTables.invitations.validator.fields;

// ============================================
// MEMBER QUERIES
// ============================================

export const listMembers = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const members = await ctx.db
      .query("organizationMembers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    return members.map((m) => ({
      createdAt: m.createdAt,
      id: m._id,
      role: m.role,
      userId: m.userId,
    }));
  },
  returns: v.array(
    v.object({
      createdAt: memberFields.createdAt,
      id: v.id("organizationMembers"),
      role: memberFields.role,
      userId: memberFields.userId,
    })
  ),
});

export const listInvitations = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const invitations = await ctx.db
      .query("invitations")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    return invitations.map((inv) => ({
      createdAt: inv.createdAt,
      email: inv.email,
      expiresAt: inv.expiresAt,
      id: inv._id,
      role: inv.role,
      status: inv.status,
    }));
  },
  returns: v.array(
    v.object({
      createdAt: invitationFields.createdAt,
      email: invitationFields.email,
      expiresAt: invitationFields.expiresAt,
      id: v.id("invitations"),
      role: invitationFields.role,
      status: invitationFields.status,
    })
  ),
});

// ============================================
// INVITATION MUTATIONS
// ============================================

/** A leaked secret key must not be able to mint admins, so the API only invites members. */
export const createInvitation = internalMutation({
  args: {
    email: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      throw apiError("not_found", "Workspace not found");
    }
    const { invitationId } = await inviteToOrganization(ctx, {
      email: args.email,
      inviter: { _id: API_ACTOR_ID, name: `${org.name} API` },
      organizationId: args.organizationId,
      role: "member",
    });
    return { id: invitationId };
  },
  returns: v.object({ id: v.id("invitations") }),
});

export const cancelInvitation = internalMutation({
  args: {
    invitationId: v.id("invitations"),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const invitation = await requireOwned(ctx, "invitations", {
      id: args.invitationId,
      organizationId: args.organizationId,
    });

    if (invitation.status !== "pending") {
      throw apiError("conflict", "Can only cancel pending invitations");
    }

    await ctx.db.delete(args.invitationId);
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});
