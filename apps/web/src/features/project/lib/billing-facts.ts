import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { nearDayLabel } from "@/lib/moment-label";

export type BillingStatus = NonNullable<
  FunctionReturnType<typeof api.billing.queries.getStatus>
>;

const UNPAID_STATUSES: readonly string[] = ["past_due", "unpaid", "incomplete"];

/** A plan that stopped because the card was refused, not because of a choice. */
export const isPaymentFailing = ({
  subscription,
  tier,
}: Pick<BillingStatus, "subscription" | "tier">): boolean =>
  tier === "free" &&
  subscription !== null &&
  UNPAID_STATUSES.includes(subscription.status);

/** One sentence: the plan, and when it changes next. */
export const planSummary = ({
  subscription,
  tier,
}: Pick<BillingStatus, "subscription" | "tier">): string => {
  if (tier === "free") {
    return "This workspace is on Free. No card, no time limit.";
  }
  if (!subscription) {
    return "This workspace is on Pro.";
  }
  const { cancelAt, cancelAtPeriodEnd, currentPeriodEnd } = subscription;
  const lastDay = nearDayLabel(currentPeriodEnd);
  return cancelAtPeriodEnd || cancelAt
    ? `This workspace is on Pro until ${lastDay}, then goes back to Free.`
    : `This workspace is on Pro. It renews on ${lastDay}.`;
};

const NEAR_LIMIT = 0.8;

export type UsageLevel = "full" | "near" | "ok";

export const usageLevel = (used: number, limit: number): UsageLevel => {
  if (used >= limit) {
    return "full";
  }
  return used >= limit * NEAR_LIMIT ? "near" : "ok";
};
