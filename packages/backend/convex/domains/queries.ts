import { v } from "convex/values";
import { internalQuery, query } from "../_generated/server";
import {
  publicOrganizationValidator,
  toPublicOrganization,
} from "../organizations/queries";
import { viewerMembership } from "../shared/access";
import { isOrgAdmin } from "../shared/membership";
import { findDomainOwner } from "./claims";
import { domainProblem, readDomainProblem } from "./domain_problem";
import type { DomainStep } from "./next_step";
import { nextDomainStep } from "./next_step";

export const getByCustomDomain = query({
  args: { domain: v.string() },
  handler: async (ctx, args) => {
    const org = await findDomainOwner(ctx, args.domain.toLowerCase());
    return org?.isPublic ? await toPublicOrganization(ctx, org) : null;
  },
  returns: v.union(v.null(), publicOrganizationValidator),
});

export const getDomainStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const membership = await viewerMembership(ctx, args.organizationId);
    if (!membership) {
      return null;
    }

    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return null;
    }

    return {
      customDomain: org.customDomain,
      customDomainChallengeToken: isOrgAdmin(membership.role)
        ? org.customDomainChallengeToken
        : undefined,
      customDomainError: readDomainProblem(org.customDomainError),
      customDomainLastCheckedAt: org.customDomainLastCheckedAt,
      customDomainStatus: org.customDomainStatus,
      customDomainVerification: org.customDomainVerification,
      isPublic: org.isPublic,
      slug: org.slug,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      customDomain: v.optional(v.string()),
      customDomainChallengeToken: v.optional(v.string()),
      customDomainError: v.optional(domainProblem),
      customDomainLastCheckedAt: v.optional(v.number()),
      customDomainStatus: v.optional(
        v.union(
          v.literal("pending_verification"),
          v.literal("active"),
          v.literal("invalid_configuration"),
          v.literal("removing"),
          v.literal("error")
        )
      ),
      customDomainVerification: v.optional(
        v.array(
          v.object({
            domain: v.string(),
            reason: v.optional(v.string()),
            type: v.string(),
            value: v.string(),
          })
        )
      ),
      isPublic: v.boolean(),
      slug: v.string(),
    })
  ),
});

export const getPendingDomains = internalQuery({
  args: {},
  handler: async (ctx) => {
    const orgs = await ctx.db.query("organizations").collect();

    const pending: Array<{
      organizationId: (typeof orgs)[0]["_id"];
      domain: string;
      lastCheckedAt: number | undefined;
      step: DomainStep;
    }> = [];

    for (const org of orgs) {
      if (
        !(org.customDomain && org.customDomainStatus) ||
        org.customDomainStatus === "active" ||
        org.customDomainStatus === "removing"
      ) {
        continue;
      }

      pending.push({
        domain: org.customDomain,
        lastCheckedAt: org.customDomainLastCheckedAt,
        organizationId: org._id,
        step: nextDomainStep(org),
      });
    }

    return pending;
  },
  returns: v.array(
    v.object({
      domain: v.string(),
      lastCheckedAt: v.optional(v.number()),
      organizationId: v.id("organizations"),
      step: v.union(v.literal("add"), v.literal("remove"), v.literal("verify")),
    })
  ),
});

export const getActiveDomainOrgs = internalQuery({
  args: {},
  handler: async (ctx) => {
    const orgs = await ctx.db.query("organizations").collect();

    const active: Array<{
      organizationId: (typeof orgs)[0]["_id"];
      domain: string;
    }> = [];

    for (const org of orgs) {
      if (org.customDomain && org.customDomainStatus === "active") {
        active.push({
          domain: org.customDomain,
          organizationId: org._id,
        });
      }
    }

    return active;
  },
  returns: v.array(
    v.object({
      domain: v.string(),
      organizationId: v.id("organizations"),
    })
  ),
});
