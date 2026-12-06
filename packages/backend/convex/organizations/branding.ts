import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";

export interface EffectiveBranding {
  hideBranding: boolean;
  primaryColor: string | undefined;
}

/**
 * Branding is a Pro feature: once the plan lapses, visitors get the defaults.
 * The stored values stay so upgrading again restores them.
 */
export const getEffectiveBranding = async (
  ctx: QueryCtx,
  org: Doc<"organizations">
): Promise<EffectiveBranding> => {
  const isPro = (await getOrgTier(ctx, org._id)) === "pro";
  return {
    hideBranding: isPro && org.hideBranding === true,
    primaryColor: isPro ? org.primaryColor : undefined,
  };
};
