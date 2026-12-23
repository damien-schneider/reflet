import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { getEffectiveBranding } from "../organizations/branding";
import { viewerMembership } from "../shared/access";
import { subscriptionTier } from "../shared/validators";
import {
  getOrgSubscription,
  getOrgTier,
  planTierFor,
} from "./org_subscription";
import { PLAN_LIMITS } from "./plan_limits";
import { usedRequests } from "./requests/used";
import { stripeTimestampToMs } from "./stripe_timestamp";

const planLimits = v.object({
  customBranding: v.boolean(),
  customDomain: v.boolean(),
  maxFeedback: v.number(),
  /** Infinity on Pro: a float, which `v.number()` and the client both carry. */
  maxMembers: v.number(),
  maxMonitors: v.number(),
  minCheckIntervalMinutes: v.number(),
  prioritySupport: v.boolean(),
  releaseEmails: v.boolean(),
  supportEmailDomain: v.boolean(),
});

const countMembers = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<number> => {
  const members = await ctx.db
    .query("organizationMembers")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .collect();
  return members.length;
};

export const getStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const membership = await viewerMembership(ctx, args.organizationId);
    if (!membership) {
      return null;
    }

    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return null;
    }

    const subscription = await getOrgSubscription(ctx, args.organizationId);
    const tier = planTierFor(subscription);

    const isOwner = membership.role === "owner";

    return {
      canManageBilling: isOwner,
      isOwner,
      limits: PLAN_LIMITS[tier],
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
        feedback: await usedRequests(ctx, args.organizationId, tier),
        members: await countMembers(ctx, args.organizationId),
      },
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      canManageBilling: v.boolean(),
      isOwner: v.boolean(),
      limits: planLimits,
      status: v.string(),
      subscription: v.union(
        v.null(),
        v.object({
          cancelAt: v.optional(v.number()),
          cancelAtPeriodEnd: v.boolean(),
          currentPeriodEnd: v.number(),
          priceId: v.string(),
          status: v.string(),
        })
      ),
      tier: subscriptionTier,
      usage: v.object({ feedback: v.number(), members: v.number() }),
    })
  ),
});

/** What visitors of the public pages may know about the plan. */
export const getPublicPlanFeatures = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return { canEmailSubscribers: false, hideBranding: false };
    }
    const { hideBranding } = await getEffectiveBranding(ctx, org);
    const tier = await getOrgTier(ctx, org._id);
    return {
      canEmailSubscribers: PLAN_LIMITS[tier].releaseEmails,
      hideBranding,
    };
  },
  returns: v.object({
    canEmailSubscribers: v.boolean(),
    hideBranding: v.boolean(),
  }),
});
