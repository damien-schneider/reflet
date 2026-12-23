import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internalMutation, internalQuery } from "../_generated/server";

const DAY_MS = 24 * 60 * 60 * 1000;
const UNPROVEN_CLAIM_LIFETIME_MS = 7 * DAY_MS;
const CLAIMS_PER_RUN = 50;
const MAX_CLAIMS_PER_DOMAIN = 100;

export const NO_DOMAIN = {
  customDomain: undefined,
  customDomainChallengeToken: undefined,
  customDomainError: undefined,
  customDomainLastCheckedAt: undefined,
  customDomainPendingSince: undefined,
  customDomainStatus: undefined,
  customDomainVerification: undefined,
} as const;

/** Anybody can type a domain in. Only the workspace that proved it owns it. */
export const findDomainOwner = async (
  ctx: QueryCtx,
  domain: string
): Promise<Doc<"organizations"> | null> =>
  await ctx.db
    .query("organizations")
    .withIndex("by_custom_domain", (q) =>
      q.eq("customDomain", domain).eq("customDomainStatus", "active")
    )
    .first();

const otherClaims = async (
  ctx: QueryCtx,
  domain: string,
  organizationId: Id<"organizations">
): Promise<Doc<"organizations">[]> => {
  const claims = await ctx.db
    .query("organizations")
    .withIndex("by_custom_domain", (q) => q.eq("customDomain", domain))
    .take(MAX_CLAIMS_PER_DOMAIN);
  return claims.filter(({ _id }) => _id !== organizationId);
};

/** Whoever proves a domain ends every other claim to it. */
export const endOtherClaims = async (
  ctx: MutationCtx,
  domain: string,
  organizationId: Id<"organizations">
): Promise<void> => {
  for (const claim of await otherClaims(ctx, domain, organizationId)) {
    await ctx.db.patch(claim._id, NO_DOMAIN);
  }
};

export const isClaimedElsewhere = internalQuery({
  args: { domain: v.string(), organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const claims = await otherClaims(ctx, args.domain, args.organizationId);
    return claims.some(
      ({ customDomainStatus }) => customDomainStatus !== "removing"
    );
  },
  returns: v.boolean(),
});

/** Lets go of domains nobody proved within a week. */
export const dropUnproven = internalMutation({
  args: {},
  handler: async (ctx) => {
    // The lower bound leaves out workspaces without the date: they sort first.
    const lapsed = await ctx.db
      .query("organizations")
      .withIndex("by_domain_pending_since", (q) =>
        q
          .gt("customDomainPendingSince", 0)
          .lt(
            "customDomainPendingSince",
            Date.now() - UNPROVEN_CLAIM_LIFETIME_MS
          )
      )
      .take(CLAIMS_PER_RUN);
    for (const { _id: organizationId, customDomain: domain } of lapsed) {
      await ctx.db.patch(organizationId, NO_DOMAIN);
      if (domain) {
        await ctx.scheduler.runAfter(
          0,
          internal.domains.actions.removeDomainAction,
          { domain, organizationId }
        );
      }
    }
    if (lapsed.length === CLAIMS_PER_RUN) {
      await ctx.scheduler.runAfter(0, internal.domains.claims.dropUnproven, {});
    }
    return null;
  },
  returns: v.null(),
});
