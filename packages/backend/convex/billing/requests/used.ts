import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import type { PlanTier } from "../plan_limits";
import { PLAN_LIMITS } from "../plan_limits";
import { COUNTED_ON_THE_SPOT, countRequests, storedCount } from "./count";

/**
 * How many requests a plan holds already, for people to read. Above a few
 * hundred it is the last count of `room.ts`, which only large plans keep.
 */
export const usedRequests = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  tier: PlanTier
): Promise<number> => {
  if (PLAN_LIMITS[tier].maxFeedback > COUNTED_ON_THE_SPOT) {
    const known = await storedCount(ctx, organizationId);
    if (known && known.requests > COUNTED_ON_THE_SPOT) {
      return known.requests;
    }
  }
  return await countRequests(
    ctx,
    organizationId,
    PLAN_LIMITS.pro.maxFeedback + 1
  );
};
