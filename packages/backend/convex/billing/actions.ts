import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import { action } from "../_generated/server";
import { requireAuthUser } from "../shared/access";
import {
  createCheckoutSessionWithPromoCodes,
  STRIPE_PRICES,
  stripeClient,
} from "./stripe";

export const createCheckoutSession = action({
  args: {
    cancelUrl: v.string(),
    organizationId: v.id("organizations"),
    priceKey: v.union(v.literal("proMonthly"), v.literal("proYearly")),
    successUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const membership = await ctx.runQuery(
      internal.shared.access.membershipForUser,
      {
        organizationId: args.organizationId,
        userId: user._id,
      }
    );

    if (!membership) {
      throw new ConvexError("You are not a member of this workspace");
    }

    if (membership.role !== "owner") {
      throw new ConvexError("Only the workspace owner can manage billing");
    }

    const org = await ctx.runQuery(internal.billing.internal.getOrg, {
      organizationId: args.organizationId,
    });

    if (!org) {
      throw new ConvexError("Workspace not found");
    }

    const priceId = STRIPE_PRICES[args.priceKey];
    if (!priceId) {
      console.error(
        `No Stripe price for ${args.priceKey}. Set STRIPE_PRICE_PRO_MONTHLY and STRIPE_PRICE_PRO_YEARLY.`
      );
      throw new ConvexError(
        "This price isn’t available right now. Try again later."
      );
    }

    let customerId = org.stripeCustomerId;

    if (!customerId) {
      const result = await stripeClient.getOrCreateCustomer(ctx, {
        email: user.email,
        name: org.name,
        userId: args.organizationId,
      });
      customerId = result.customerId;

      await ctx.runMutation(internal.billing.internal.setOrgStripeCustomer, {
        organizationId: args.organizationId,
        stripeCustomerId: customerId,
      });
    }

    const result = await createCheckoutSessionWithPromoCodes({
      cancelUrl: args.cancelUrl,
      customerId,
      orgId: args.organizationId,
      priceId,
      successUrl: args.successUrl,
    });

    return {
      sessionId: result.sessionId,
      url: result.url,
    };
  },
});

export const createCustomerPortalSession = action({
  args: {
    organizationId: v.id("organizations"),
    returnUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const membership = await ctx.runQuery(
      internal.shared.access.membershipForUser,
      {
        organizationId: args.organizationId,
        userId: user._id,
      }
    );

    if (membership?.role !== "owner") {
      throw new ConvexError("Only the workspace owner can manage billing");
    }

    const org = await ctx.runQuery(internal.billing.internal.getOrg, {
      organizationId: args.organizationId,
    });

    if (!org?.stripeCustomerId) {
      throw new ConvexError(
        "This workspace has no paid plan yet. Upgrade to Pro first."
      );
    }

    const result = await stripeClient.createCustomerPortalSession(ctx, {
      customerId: org.stripeCustomerId,
      returnUrl: args.returnUrl,
    });

    return {
      url: result.url,
    };
  },
});
