import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { getEffectiveBranding } from "../organizations/branding";
import { getOrgSubscription, planTierFor } from "./org_subscription";
import { stripeTimestampToMs } from "./stripe_timestamp";

export const PLAN_LIMITS = {
  free: {
    apiAccess: false,
    customBranding: false,
    customDomain: false,
    maxFeedback: 100,
    maxMembers: 3,
    maxMonitors: 10,
    minCheckIntervalMinutes: 5,
    prioritySupport: false,
    supportEmailDomain: false,
  },
  pro: {
    apiAccess: true,
    customBranding: true,
    customDomain: true,
    maxFeedback: 5000,
    maxMembers: Number.POSITIVE_INFINITY, // Unlimited
    maxMonitors: 100,
    minCheckIntervalMinutes: 1,
    prioritySupport: true,
    supportEmailDomain: true,
  },
} as const;

/** Feedback in the trash does not count against the plan limit. */
export const countActiveFeedback = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<number> => {
  const feedback = await ctx.db
    .query("feedback")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .collect();
  return feedback.filter((item) => !item.deletedAt).length;
};

export const getStatus = query({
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

    if (!membership) {
      return null;
    }

    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return null;
    }

    const subscription = await getOrgSubscription(ctx, args.organizationId);
    const tier = planTierFor(subscription);

    const members = await ctx.db
      .query("organizationMembers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    const limits = PLAN_LIMITS[tier];
    const isOwner = membership.role === "owner";

    return {
      canManageBilling: isOwner,
      isOwner,
      limits,
      status: subscription?.status ?? "none",
      subscription: subscription
        ? {
            cancelAt: subscription.cancelAt,
            cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
            currentPeriodEnd: stripeTimestampToMs(
              subscription.currentPeriodEnd
            ),
            priceId: subscription.priceId,
            status: subscription.status,
          }
        : null,
      tier,
      usage: {
        feedback: await countActiveFeedback(ctx, args.organizationId),
        members: members.length,
      },
    };
  },
});

export const getPublicPlanFeatures = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return { hideBranding: false };
    }
    const { hideBranding } = await getEffectiveBranding(ctx, org);
    return { hideBranding };
  },
  returns: v.object({ hideBranding: v.boolean() }),
});
