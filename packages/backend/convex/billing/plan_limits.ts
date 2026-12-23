/**
 * What each plan allows and costs. Pure data, so the backend that enforces a
 * limit and the marketing page that states it read the same number.
 */

export type PlanTier = "free" | "pro";

export const PLAN_LIMITS = {
  free: {
    customBranding: false,
    customDomain: false,
    maxFeedback: 100,
    maxMembers: 3,
    maxMonitors: 10,
    minCheckIntervalMinutes: 5,
    prioritySupport: false,
    releaseEmails: false,
    supportEmailDomain: false,
  },
  pro: {
    customBranding: true,
    customDomain: true,
    maxFeedback: 5000,
    maxMembers: Number.POSITIVE_INFINITY,
    maxMonitors: 100,
    minCheckIntervalMinutes: 1,
    prioritySupport: true,
    releaseEmails: true,
    supportEmailDomain: true,
  },
} as const;

export const PLAN_CURRENCY = "EUR";

/** Prices in euros. `yearly` is one payment for twelve months. */
export const PLAN_PRICES = {
  free: { monthly: 0, yearly: 0 },
  pro: { monthly: 15, yearly: 150 },
} as const;

const MONTHS_PER_YEAR = 12;

/** What a month costs when the year is paid at once: 12.5 for Pro. */
export const monthlyPriceBilledYearly = (tier: PlanTier): number =>
  PLAN_PRICES[tier].yearly / MONTHS_PER_YEAR;

/** Months that paying yearly saves: 2 for Pro. */
export const PRO_YEARLY_FREE_MONTHS =
  MONTHS_PER_YEAR - PLAN_PRICES.pro.yearly / PLAN_PRICES.pro.monthly;
