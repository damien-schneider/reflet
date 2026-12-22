import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { findUserIdByEmail } from "../auth/helpers";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import { normalizeEmail } from "../email/suppression";
import { requireOrgAdmin } from "../shared/access";
import { rateLimiter } from "../shared/rate_limits";
import {
  invitationStatus,
  isValidEmail,
  memberRole,
} from "../shared/validators";

const siteUrl = process.env.SITE_URL ?? "";
export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const invitationDoc = v.object({
  _creationTime: v.number(),
  _id: v.id("invitations"),
  createdAt: v.number(),
  email: v.string(),
  expiresAt: v.number(),
  inviterId: v.string(),
  lastSentAt: v.optional(v.number()),
  organizationId: v.id("organizations"),
  role: memberRole,
  status: invitationStatus,
  token: v.string(),
});

const myInvitation = v.object({
  ...invitationDoc.fields,
  organizationLogo: v.optional(v.string()),
  organizationName: v.string(),
});

export const listPending = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }

    const membership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", args.organizationId).eq("userId", user._id)
      )
      .unique();

    if (!membership || membership.role === "member") {
      return [];
    }

    const invitations = await ctx.db
      .query("invitations")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();

    return invitations;
  },
  returns: v.array(invitationDoc),
});

export const listMyPendingInvitations = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user?.email) {
      return [];
    }

    const now = Date.now();
    const invitations = await ctx.db
      .query("invitations")
      .withIndex("by_email", (q) => q.eq("email", user.email.toLowerCase()))
      .filter((q) =>
        q.and(
          q.eq(q.field("status"), "pending"),
          q.gt(q.field("expiresAt"), now)
        )
      )
      .collect();

    const invitationsWithOrg = await Promise.all(
      invitations.map(async (invitation) => {
        const org = await ctx.db.get(invitation.organizationId);
        return {
          ...invitation,
          organizationLogo: org?.logo,
          organizationName: org?.name ?? "Unknown",
        };
      })
    );

    return invitationsWithOrg;
  },
  returns: v.array(myInvitation),
});

export const getByToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!invitation) {
      return null;
    }

    const org = await ctx.db.get(invitation.organizationId);
    if (!org) {
      return null;
    }

    return {
      ...invitation,
      organizationLogo: org.logo,
      organizationName: org.name,
    };
  },
  returns: v.union(
    v.object({
      ...invitationDoc.fields,
      organizationLogo: v.optional(v.string()),
      organizationName: v.string(),
    }),
    v.null()
  ),
});

const assertInvitationSlotAvailable = async (
  ctx: MutationCtx,
  options: { email: string; org: Doc<"organizations"> }
): Promise<void> => {
  const { email, org } = options;
  const currentMembers = await ctx.db
    .query("organizationMembers")
    .withIndex("by_organization", (q) => q.eq("organizationId", org._id))
    .collect();
  const now = Date.now();
  const pendingInvitations: Doc<"invitations">[] = [];
  const invitations = await ctx.db
    .query("invitations")
    .withIndex("by_organization", (q) => q.eq("organizationId", org._id))
    .filter((q) => q.eq(q.field("status"), "pending"))
    .collect();
  for (const invitation of invitations) {
    if (invitation.expiresAt > now) {
      pendingInvitations.push(invitation);
    } else if (invitation.email === email) {
      await ctx.db.patch(invitation._id, { status: "expired" });
    }
  }

  const tier = await getOrgTier(ctx, org._id);
  const limit = PLAN_LIMITS[tier].maxMembers;
  if (currentMembers.length + pendingInvitations.length >= limit) {
    throw new ConvexError(
      `The Free plan holds ${limit} members, pending invitations included. Remove one, or upgrade to Pro.`
    );
  }

  if (pendingInvitations.some((invitation) => invitation.email === email)) {
    throw new ConvexError("An invitation has already been sent to this email");
  }

  for (const member of currentMembers) {
    const memberUser = await authComponent.getAnyUserById(ctx, member.userId);
    if (memberUser?.email?.toLowerCase() === email) {
      throw new ConvexError(
        "This person is already a member of this workspace"
      );
    }
  }
};

export interface Inviter {
  _id: string;
  email?: string | null;
  name?: string | null;
}

/** Emails the invitation link, and pushes it to the invitee when they already have an account. */
export const deliverInvitation = async (
  ctx: MutationCtx,
  options: {
    invitation: Pick<
      Doc<"invitations">,
      "email" | "organizationId" | "role" | "token"
    >;
    inviter: Inviter;
    organizationName: string;
  }
): Promise<void> => {
  const { invitation, inviter, organizationName } = options;
  if (invitation.role === "owner") {
    throw new ConvexError("Owner invitations are not supported");
  }
  await rateLimiter.limit(ctx, "invitationEmailPerOrg", {
    key: invitation.organizationId,
    throws: true,
  });
  await rateLimiter.limit(ctx, "invitationEmailPerUser", {
    key: inviter._id,
    throws: true,
  });

  const inviterName = inviter.name || inviter.email || "A teammate";
  const invitePath = `/invite/${invitation.token}`;
  const inviteeId = await findUserIdByEmail(ctx, invitation.email);
  if (inviteeId) {
    await ctx.scheduler.runAfter(
      0,
      internal.notifications.push.sendPushNotification,
      {
        message: `${inviterName} invited you to join as ${invitation.role === "admin" ? "an admin" : "a member"}.`,
        title: `Invitation to join ${organizationName}`,
        type: "invitation",
        url: invitePath,
        userId: inviteeId,
      }
    );
  }

  const suppressed = await ctx.runQuery(
    internal.email.suppression.isEmailSuppressed,
    { email: invitation.email }
  );
  if (suppressed) {
    return;
  }

  await ctx.scheduler.runAfter(0, internal.email.renderer.sendInvitationEmail, {
    acceptUrl: `${siteUrl}${invitePath}`,
    inviterName,
    organizationName,
    role: invitation.role,
    to: invitation.email,
  });
};

/** The one path that mints an invitation: validates the address, checks the seat, delivers it. */
export const inviteToOrganization = async (
  ctx: MutationCtx,
  options: {
    email: string;
    inviter: Inviter;
    organizationId: Id<"organizations">;
    role: "admin" | "member";
  }
): Promise<{ invitationId: Id<"invitations">; token: string }> => {
  const email = normalizeEmail(options.email);
  if (!isValidEmail(email)) {
    throw new ConvexError("Invalid email address");
  }

  const org = await ctx.db.get(options.organizationId);
  if (!org) {
    throw new ConvexError("Workspace not found");
  }
  await assertInvitationSlotAvailable(ctx, { email, org });

  const invitation = {
    email,
    organizationId: options.organizationId,
    role: options.role,
    token: crypto.randomUUID(),
  };
  const now = Date.now();
  const invitationId = await ctx.db.insert("invitations", {
    ...invitation,
    createdAt: now,
    expiresAt: now + INVITATION_TTL_MS,
    inviterId: options.inviter._id,
    status: "pending",
  });

  await deliverInvitation(ctx, {
    invitation,
    inviter: options.inviter,
    organizationName: org.name,
  });

  return { invitationId, token: invitation.token };
};

export const create = mutation({
  args: {
    email: v.string(),
    organizationId: v.id("organizations"),
    role: v.union(v.literal("admin"), v.literal("member")),
  },
  handler: async (ctx, args) => {
    const { membership, user } = await requireOrgAdmin(
      ctx,
      args.organizationId,
      "invite members"
    );
    if (args.role === "admin" && membership.role !== "owner") {
      throw new ConvexError("Only the owner can invite admins");
    }
    return await inviteToOrganization(ctx, { ...args, inviter: user });
  },
  returns: v.object({
    invitationId: v.id("invitations"),
    token: v.string(),
  }),
});
