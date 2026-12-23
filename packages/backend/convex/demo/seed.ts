import { v } from "convex/values";
import { components } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { findUserIdByEmail } from "../auth/user_by_email";
import { insertOrganization } from "../organizations/mutations";
import { DAY, seedCustomers } from "./people";
import { seedRequests } from "./requests";
import { seedShip } from "./ship";
import { seedStatus } from "./status";
import { seedSupport } from "./support";
import { seedSurveys } from "./surveys";

const requireUserId = async (
  ctx: MutationCtx,
  email: string
): Promise<string> => {
  const userId = await findUserIdByEmail(ctx, email.toLowerCase().trim());
  if (!userId) {
    throw new Error(`Sign up with ${email} first, then run the seed again.`);
  }
  return userId;
};

const putOnPro = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
) => {
  await ctx.runMutation(components.stripe.private.handleSubscriptionCreated, {
    cancelAtPeriodEnd: false,
    currentPeriodEnd: Math.floor((Date.now() + 365 * DAY) / 1000),
    metadata: { orgId: organizationId },
    priceId: "price_demo",
    status: "active",
    stripeCustomerId: `cus_demo_${organizationId}`,
    stripeSubscriptionId: `sub_demo_${organizationId}`,
  });
  await ctx.db.patch(organizationId, {
    subscriptionStatus: "active",
    subscriptionTier: "pro",
  });
};

/**
 * Fills a new workspace with believable activity, for local development and
 * screenshots. Set ALLOW_DEMO_SEED=true on the deployment, then:
 * `convex run demo/seed:run '{"ownerEmail":"you@example.com","slug":"acme"}'`.
 */
export const run = internalMutation({
  args: {
    memberEmails: v.optional(v.array(v.string())),
    ownerEmail: v.string(),
    plan: v.optional(v.union(v.literal("free"), v.literal("pro"))),
    slug: v.string(),
  },
  handler: async (ctx, { memberEmails = [], ownerEmail, plan, slug }) => {
    if (process.env.ALLOW_DEMO_SEED !== "true") {
      throw new Error(
        "Demo data is off. Set ALLOW_DEMO_SEED=true to allow it."
      );
    }
    const ownerId = await requireUserId(ctx, ownerEmail);
    const { id: organizationId } = await insertOrganization(ctx, {
      isPublic: true,
      name: "Acme",
      slug,
      userId: ownerId,
    });
    await ctx.db.patch(organizationId, { supportEnabled: true });
    const now = Date.now();
    for (const email of memberEmails) {
      await ctx.db.insert("organizationMembers", {
        createdAt: now,
        organizationId,
        role: "member",
        userId: await requireUserId(ctx, email),
      });
    }
    if (plan !== "free") {
      await putOnPro(ctx, organizationId);
    }

    const scope = { now, organizationId, ownerId };
    const demo = { ...scope, customers: await seedCustomers(ctx, scope) };
    const requests = await seedRequests(ctx, demo);
    await seedShip(ctx, demo, requests);
    await seedSupport(ctx, demo);
    await seedStatus(ctx, demo);
    await seedSurveys(ctx, demo);
    return { organizationId };
  },
  returns: v.object({ organizationId: v.id("organizations") }),
});
