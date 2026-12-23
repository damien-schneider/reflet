import type { PlanTier } from "@reflet/backend/convex/billing/plan_limits";
import {
  monthlyPriceBilledYearly,
  PLAN_CURRENCY,
  PLAN_LIMITS,
  PLAN_PRICES,
} from "@reflet/backend/convex/billing/plan_limits";

export interface PricingPlan {
  action: string;
  description: string;
  features: readonly string[];
  lead?: string;
  name: string;
  tier: PlanTier;
}

const COUNT = new Intl.NumberFormat("en");

/** €0, €12.50, €150: cents only when there are any. */
export function priceFormat(amount: number) {
  return {
    currency: PLAN_CURRENCY,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    style: "currency",
  } as const;
}

export function formatPrice(amount: number) {
  return new Intl.NumberFormat("en", priceFormat(amount)).format(amount);
}

/** What the limit on requests leaves out. */
export const NOT_COUNTED =
  "Spam, merged requests, the trash and what still waits for your review don’t count.";

export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    action: "Start for free",
    description: "For one person or a small team getting started.",
    features: [
      `${PLAN_LIMITS.free.maxMembers} teammates`,
      `${COUNT.format(PLAN_LIMITS.free.maxFeedback)} requests on your board`,
      "In-app widget and React SDK",
      "Public board, roadmap and changelog",
      "REST API and webhooks",
      "Your logo",
    ],
    name: "Free",
    tier: "free",
  },
  {
    action: "Get started with Pro",
    description: "For teams that ship often, under their own brand.",
    features: [
      "Unlimited teammates",
      `${COUNT.format(PLAN_LIMITS.pro.maxFeedback)} requests on your board`,
      "Emails to the people who asked when it ships",
      "Your own domain",
      "Your colors and styling",
      "No Reflet branding",
      "Support replies from your own domain",
      "Priority support",
    ],
    lead: "Everything in Free, and",
    name: "Pro",
    tier: "pro",
  },
];

/** The large number is always what one month costs. */
export function planPrice(tier: PlanTier, isYearly: boolean) {
  const { monthly, yearly } = PLAN_PRICES[tier];
  if (tier === "free") {
    return { amount: monthly, note: "No card, no time limit" };
  }
  return isYearly
    ? {
        amount: monthlyPriceBilledYearly(tier),
        note: `${formatPrice(yearly)} billed yearly, or ${formatPrice(monthly)} month to month`,
      }
    : {
        amount: monthly,
        note: `Billed monthly, or ${formatPrice(yearly)} for the whole year`,
      };
}
