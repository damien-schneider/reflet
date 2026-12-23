import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import { normalizeEmail } from "../email/suppression";
import { requireAuthUser, requireOrgAdmin } from "../shared/access";
import { goneError } from "../shared/gone";
import { getOrgMembership } from "../shared/membership";
import { deliverInvitation, INVITATION_TTL_MS } from "./invitations";

// Deployments that skip email verification never set emailVerified for password sign-ups.
const emailVerificationRequired =
  process.env.SKIP_EMAIL_VERIFICATION !== "true";

export const accept = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!invitation) {
      throw new ConvexError(
        "This invitation was withdrawn. Ask for a new one."
      );
    }
    if (invitation.status === "accepted") {
      throw new ConvexError("This invitation was used already.");
    }
    if (invitation.status !== "pending" || invitation.expiresAt < Date.now()) {
      throw new ConvexError("This invitation has expired. Ask for a new one.");
    }

    if (normalizeEmail(user.email) !== invitation.email) {
      throw new ConvexError(
        "This invitation was sent to another email address. Sign in with that one."
      );
    }
    if (emailVerificationRequired && !user.emailVerified) {
      throw new ConvexError(
        "Verify your email address first, then open the invitation again."
      );
    }

    if (await getOrgMembership(ctx, invitation.organizationId, user._id)) {
      throw new ConvexError("You’re already a member of this workspace.");
    }

    const org = await ctx.db.get(invitation.organizationId);
    if (!org) {
      throw goneError("workspace");
    }

    const currentMembers = await ctx.db
      .query("organizationMembers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", invitation.organizationId)
      )
      .collect();

    const tier = await getOrgTier(ctx, org._id);
    const limit = PLAN_LIMITS[tier].maxMembers;
    if (currentMembers.length >= limit) {
      throw new ConvexError(
        "This workspace is full. Ask the person who invited you to make room."
      );
    }

    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: invitation.organizationId,
      role: invitation.role,
      userId: user._id,
    });

    await ctx.db.patch(invitation._id, { status: "accepted" });

    return invitation.organizationId;
  },
  returns: v.id("organizations"),
});

export const cancel = mutation({
  args: { invitationId: v.id("invitations") },
  handler: async (ctx, args) => {
    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation) {
      throw goneError("invitation");
    }
    await requireOrgAdmin(ctx, invitation.organizationId, "cancel invitations");

    await ctx.db.delete(args.invitationId);
    return true;
  },
  returns: v.boolean(),
});

const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

export const resend = mutation({
  args: { invitationId: v.id("invitations") },
  handler: async (ctx, args) => {
    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation) {
      throw goneError("invitation");
    }
    const { user } = await requireOrgAdmin(
      ctx,
      invitation.organizationId,
      "send invitations again"
    );
    if (invitation.status !== "pending") {
      throw new ConvexError("This invitation was answered already.");
    }

    const lastSent = invitation.lastSentAt ?? invitation.createdAt;
    const timeSinceLastSent = Date.now() - lastSent;

    if (timeSinceLastSent < RESEND_COOLDOWN_MS) {
      const remainingSeconds = Math.ceil(
        (RESEND_COOLDOWN_MS - timeSinceLastSent) / 1000
      );
      throw new ConvexError(
        `This invitation was just sent. Try again in ${remainingSeconds} seconds.`
      );
    }

    const org = await ctx.db.get(invitation.organizationId);
    if (!org) {
      throw goneError("workspace");
    }

    const now = Date.now();
    await ctx.db.patch(invitation._id, {
      expiresAt: now + INVITATION_TTL_MS,
      lastSentAt: now,
    });
    await deliverInvitation(ctx, {
      invitation,
      inviter: user,
      organizationName: org.name,
    });

    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});
