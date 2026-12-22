import type { Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import { getOrgTier } from "../../../billing/org_subscription";
import { PLAN_LIMITS } from "../../../billing/plan_limits";

export const DEFAULT_CHECK_INTERVAL_MINUTES = 5;

export type CheckIntervalFloor = (requestedMinutes: number) => number;

// A monitor keeps the interval it was saved with, but the plan's minimum always
// wins, so a downgraded organization is checked (and shown) at its plan's pace.
export const loadCheckIntervalFloor = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<CheckIntervalFloor> => {
  const { minCheckIntervalMinutes } =
    PLAN_LIMITS[await getOrgTier(ctx, organizationId)];
  return (requestedMinutes) =>
    Math.max(requestedMinutes, minCheckIntervalMinutes);
};
