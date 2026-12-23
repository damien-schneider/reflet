import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { requireOrgAdmin } from "../shared/access";
import { randomSecretHex } from "../shared/hmac";
import { findDomainOwner } from "./claims";
import { validateDomainFormat } from "./vercel";

const ROOT_DOMAIN = "reflet.app";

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
  const owner = await findDomainOwner(ctx, domain);
  if (owner && owner._id !== organizationId) {
    throw new ConvexError(
      "This domain is already in use by another workspace."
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
    customDomainPendingSince: Date.now(),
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
    await requireOrgAdmin(ctx, organizationId, "manage the custom domain");
    const org = await ctx.db.get(organizationId);
    if (!org) {
      throw new ConvexError("Workspace not found.");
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
    await requireOrgAdmin(ctx, args.organizationId, "manage the custom domain");

    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      throw new ConvexError("Workspace not found.");
    }

    if (!org.customDomain) {
      throw new ConvexError("No custom domain configured for this workspace.");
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
    await requireOrgAdmin(ctx, args.organizationId, "manage the custom domain");

    const org = await ctx.db.get(args.organizationId);
    if (!org?.customDomain) {
      throw new ConvexError("No custom domain configured for this workspace.");
    }

    const { addDomainAction, verifyDomainAction } = internal.domains.actions;
    await ctx.scheduler.runAfter(
      0,
      // A refused domain never reached the host: ask it again.
      org.customDomainStatus === "error" ? addDomainAction : verifyDomainAction,
      { domain: org.customDomain, organizationId: args.organizationId }
    );
  },
  returns: v.null(),
});
