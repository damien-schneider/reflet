import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { requireAuthUser } from "../shared/access";
import { randomSecretHex } from "../shared/hmac";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { validateDomainFormat } from "./vercel";

const ROOT_DOMAIN = "reflet.app";

async function requireDomainAdmin(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<void> {
  const user = await requireAuthUser(ctx);
  const membership = await getOrgMembership(ctx, organizationId, user._id);
  if (!membership) {
    throw new ConvexError("You are not a member of this organization.");
  }
  if (!isOrgAdmin(membership.role)) {
    throw new ConvexError("Only admins and owners can manage custom domains.");
  }
}

/** The address as it is stored, or an error a person can act on. */
function requireOwnDomainName(input: string): string {
  const domain = input.toLowerCase().trim();
  if (!validateDomainFormat(domain)) {
    throw new ConvexError(
      "Invalid domain format. Please enter a valid domain like feedback.example.com."
    );
  }
  if (domain.endsWith(`.${ROOT_DOMAIN}`) || domain === ROOT_DOMAIN) {
    throw new ConvexError(
      "Cannot use reflet.app subdomains as a custom domain."
    );
  }
  return domain;
}

async function requireFreeDomain(
  ctx: QueryCtx,
  domain: string,
  organizationId: Id<"organizations">
): Promise<void> {
  if ((await getOrgTier(ctx, organizationId)) !== "pro") {
    throw new ConvexError(
      "Custom domains are a Pro feature. Upgrade your plan to add a custom domain."
    );
  }
  const owner = await ctx.db
    .query("organizations")
    .withIndex("by_custom_domain", (q) => q.eq("customDomain", domain))
    .unique();
  if (owner && owner._id !== organizationId) {
    throw new ConvexError(
      "This domain is already in use by another organization."
    );
  }
}

/** Saves the address as unproven. Returns the one it replaces, if any. */
async function claimDomain(
  ctx: MutationCtx,
  org: Doc<"organizations">,
  domain: string
): Promise<string | undefined> {
  const isSameDomain = org.customDomain === domain;
  await ctx.db.patch(org._id, {
    customDomain: domain,
    customDomainChallengeToken:
      isSameDomain && org.customDomainChallengeToken
        ? org.customDomainChallengeToken
        : randomSecretHex(),
    customDomainError: undefined,
    customDomainStatus: "pending_verification",
    customDomainVerification: undefined,
  });
  return isSameDomain ? undefined : org.customDomain;
}

export const addDomain = mutation({
  args: {
    domain: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, { domain: input, organizationId }) => {
    const domain = requireOwnDomainName(input);
    await requireDomainAdmin(ctx, organizationId);
    const org = await ctx.db.get(organizationId);
    if (!org) {
      throw new ConvexError("Organization not found.");
    }
    await requireFreeDomain(ctx, domain, organizationId);

    const replacedDomain = await claimDomain(ctx, org, domain);
    if (replacedDomain) {
      await ctx.scheduler.runAfter(
        0,
        internal.domains.actions.removeDomainAction,
        { domain: replacedDomain, organizationId }
      );
    }
    await ctx.scheduler.runAfter(0, internal.domains.actions.addDomainAction, {
      domain,
      organizationId,
    });
  },
  returns: v.null(),
});

export const removeDomain = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireDomainAdmin(ctx, args.organizationId);

    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      throw new ConvexError("Organization not found.");
    }

    if (!org.customDomain) {
      throw new ConvexError(
        "No custom domain configured for this organization."
      );
    }

    const domain = org.customDomain;

    await ctx.db.patch(args.organizationId, {
      customDomainError: undefined,
      customDomainStatus: "removing",
    });

    await ctx.scheduler.runAfter(
      0,
      internal.domains.actions.removeDomainAction,
      {
        domain,
        organizationId: args.organizationId,
      }
    );
  },
  returns: v.null(),
});

export const checkVerification = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireDomainAdmin(ctx, args.organizationId);

    const org = await ctx.db.get(args.organizationId);
    if (!org?.customDomain) {
      throw new ConvexError(
        "No custom domain configured for this organization."
      );
    }

    await ctx.scheduler.runAfter(
      0,
      internal.domains.actions.verifyDomainAction,
      {
        domain: org.customDomain,
        organizationId: args.organizationId,
      }
    );
  },
  returns: v.null(),
});
