import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { internalQuery } from "../../_generated/server";
import { getEffectiveBranding } from "../../organizations/branding";

/** How a workspace signs the emails its own customers get. */
export const customerBrand = v.object({
  hideBranding: v.boolean(),
  logo: v.optional(v.string()),
  name: v.string(),
});

export type CustomerBrand = Infer<typeof customerBrand>;

/** Mail clients load pictures from https only. */
const emailLogo = (logo: string | undefined): string | undefined =>
  logo?.startsWith("https://") ? logo : undefined;

export const customerBrandOf = async (
  ctx: QueryCtx,
  organization: Doc<"organizations">
): Promise<CustomerBrand> => ({
  hideBranding:
    organization.hideBranding === true &&
    (await getEffectiveBranding(ctx, organization)).hideBranding,
  logo: emailLogo(organization.logo),
  name: organization.name,
});

export const get = internalQuery({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const organization = await ctx.db.get(args.organizationId);
    return organization && (await customerBrandOf(ctx, organization));
  },
  returns: v.union(customerBrand, v.null()),
});
