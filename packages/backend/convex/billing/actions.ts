import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { action } from "../_generated/server";
import type { AuthUser } from "../shared/access";
import { requireOrgMemberInAction } from "../shared/action_access";
import { goneError } from "../shared/gone";
import {
  createCheckoutSessionWithPromoCodes,
  STRIPE_PRICES,
  stripeClient,
} from "./stripe";

const requireOwner = async (
  ctx: ActionCtx,
  organizationId: Id<"organizations">
): Promise<AuthUser> => {
  const { membership, user } = await requireOrgMemberInAction(
    ctx,
    organizationId
  );
  if (membership.role !== "owner") {
    throw new ConvexError("Only the workspace owner can manage billing.");
  }
  return user;
};

export const createCheckoutSession = action({
  args: {
    cancelUrl: v.string(),
    organizationId: v.id("organizations"),
    priceKey: v.union(v.literal("proMonthly"), v.literal("proYearly")),
    successUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireOwner(ctx, args.organizationId);

    const org = await ctx.runQuery(internal.billing.internal.getOrg, {
      organizationId: args.organizationId,
    });

    if (!org) {
      throw goneError("workspace");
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
  returns: v.object({
    sessionId: v.string(),
    url: v.union(v.null(), v.string()),
  }),
});

export const createCustomerPortalSession = action({
  args: {
    organizationId: v.id("organizations"),
    returnUrl: v.string(),
  },
  handler: async (ctx, args) => {
    await requireOwner(ctx, args.organizationId);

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
  returns: v.object({ url: v.string() }),
});
