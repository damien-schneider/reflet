/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import {
  monthlyPriceBilledYearly,
  PLAN_LIMITS,
  PLAN_PRICES,
  PRO_YEARLY_FREE_MONTHS,
} from "../plan_limits";

const OWNER = { _id: "user_owner", email: "owner@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

const setup = async (stripeSubscriptionStatus: string | null) => {
  const t = setupTest({
    authUsers: [OWNER, OUTSIDER],
    stripeSubscriptionStatus,
  });
  const organizationId = await t.run(async (ctx) => {
    const id = await seedOrganization(ctx, { hideBranding: true });
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: id,
      role: "owner",
      userId: OWNER._id,
    });
    return id;
  });
  const statusFor = (userId: string) =>
    t
      .withIdentity({ sessionId: userId, subject: userId })
      .query(api.billing.queries.getStatus, { organizationId });
  return { organizationId, statusFor, t };
};

test("Pro costs 15 euros a month, or 150 a year which is two months free", () => {
  expect(PLAN_PRICES.pro).toEqual({ monthly: 15, yearly: 150 });
  expect(monthlyPriceBilledYearly("pro")).toBe(12.5);
  expect(monthlyPriceBilledYearly("free")).toBe(0);
  expect(PRO_YEARLY_FREE_MONTHS).toBe(2);
});

test("the owner of a Pro workspace reads its limits, unlimited members included", async () => {
  const { statusFor } = await setup("active");

  const status = await statusFor(OWNER._id);

  expect(status?.tier).toBe("pro");
  expect(status?.limits).toEqual(PLAN_LIMITS.pro);
  expect(status?.limits.maxMembers).toBe(Number.POSITIVE_INFINITY);
  expect(status?.subscription?.status).toBe("active");
});

test("a workspace that never subscribed is on Free without a subscription", async () => {
  const { statusFor } = await setup(null);

  expect(await statusFor(OWNER._id)).toMatchObject({
    limits: PLAN_LIMITS.free,
    status: "none",
    subscription: null,
    tier: "free",
  });
});

test("someone outside the workspace cannot read its billing", async () => {
  const { statusFor } = await setup("active");

  expect(await statusFor(OUTSIDER._id)).toBeNull();
});

test("visitors learn whether subscribing by email really sends", async () => {
  const featuresFor = async (stripeSubscriptionStatus: string | null) => {
    const { organizationId, t } = await setup(stripeSubscriptionStatus);
    return await t.query(api.billing.queries.getPublicPlanFeatures, {
      organizationId,
    });
  };

  expect(await featuresFor("active")).toEqual({
    canEmailSubscribers: true,
    hideBranding: true,
  });
  expect(await featuresFor(null)).toEqual({
    canEmailSubscribers: false,
    hideBranding: false,
  });
});

test("a workspace that no longer exists shows the defaults", async () => {
  const { organizationId, t } = await setup("active");
  await t.run((ctx) => ctx.db.delete(organizationId));

  const missing: Id<"organizations"> = organizationId;
  expect(
    await t.query(api.billing.queries.getPublicPlanFeatures, {
      organizationId: missing,
    })
  ).toEqual({ canEmailSubscribers: false, hideBranding: false });
});
