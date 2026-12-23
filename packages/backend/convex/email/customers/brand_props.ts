import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";

interface BrandProps {
  hideBranding?: boolean;
  organizationLogo?: string;
}

/** What a template needs to look like the workspace its reader knows. */
export const brandProps = async (
  ctx: ActionCtx,
  organizationId: Id<"organizations"> | undefined
): Promise<BrandProps> => {
  const brand = organizationId
    ? await ctx.runQuery(internal.email.customers.brand.get, { organizationId })
    : null;
  return { hideBranding: brand?.hideBranding, organizationLogo: brand?.logo };
};
