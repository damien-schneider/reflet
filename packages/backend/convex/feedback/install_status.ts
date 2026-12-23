import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalMutation, query } from "../_generated/server";
import { hostMatchesAllowedDomains } from "../http/public_api/allowed_domains";
import { isOrgMemberViewer } from "../shared/access";
import { recordRefusedHost } from "./install_hosts";

const MAX_KEYS_READ = 50;
const MAX_REPORTS_SCANNED = 100;
const MAX_REFUSALS_SCANNED = 10;

type ApiKey = Doc<"organizationApiKeys">;

const hostOf = (url: string | undefined): string | null =>
  url && URL.canParse(url) ? new URL(url).host : null;

const isAllowedByAKey = (host: string, keys: ApiKey[]): boolean =>
  keys.some(
    ({ allowedDomains }) =>
      !allowedDomains?.length || hostMatchesAllowedDomains(host, allowedDomains)
  );

/** The first request that came through the widget or SDK, not through the REST API. */
const findFirstReport = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  // Reports sent before the widget said its name are stored as "api".
  const [fromWidget, fromApi] = await Promise.all(
    (["widget", "api"] as const).map((source) =>
      ctx.db
        .query("feedback")
        .withIndex("by_org_source", (q) =>
          q.eq("organizationId", organizationId).eq("source", source)
        )
        .take(MAX_REPORTS_SCANNED)
    )
  );
  const report = [...(fromApi ?? []), ...(fromWidget ?? [])]
    .filter(
      ({ context, deletedAt, isInternal, source }) =>
        (source === "widget" || context?.url || context?.sdkVersion) &&
        !(deletedAt || isInternal)
    )
    .sort((a, b) => a.createdAt - b.createdAt)[0];
  if (!report) {
    return null;
  }
  const screenshot = await ctx.db
    .query("feedbackScreenshots")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", report._id))
    .first();
  return {
    at: report.createdAt,
    feedbackId: report._id,
    hasScreenshot: screenshot !== null,
    host: hostOf(report.context?.url),
    sdkVersion: report.context?.sdkVersion ?? null,
    title: report.title,
  };
};

const findLastSeen = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const row = await ctx.db
    .query("feedbackInstallHosts")
    .withIndex("by_organization_seen", (q) =>
      q.eq("organizationId", organizationId).gt("lastSeenAt", 0)
    )
    .order("desc")
    .first();
  return row?.lastSeenAt
    ? {
        at: row.lastSeenAt,
        host: row.host,
        sdkVersion: row.sdkVersion ?? null,
      }
    : null;
};

/** The latest site a key refuses to this day. Allowing it makes this null. */
const findRefusedHost = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  keys: ApiKey[]
) => {
  const refused = await ctx.db
    .query("feedbackInstallHosts")
    .withIndex("by_organization_refused", (q) =>
      q.eq("organizationId", organizationId).gt("lastRefusedAt", 0)
    )
    .order("desc")
    .take(MAX_REFUSALS_SCANNED);
  const row = refused.find(({ host }) => !isAllowedByAKey(host, keys));
  return row?.lastRefusedAt ? { at: row.lastRefusedAt, host: row.host } : null;
};

/** What the Install page says about the widget: nothing yet, seen, reporting or refused. */
export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const { organizationId } = args;
    if (!(await isOrgMemberViewer(ctx, organizationId))) {
      return null;
    }
    const keys = await ctx.db
      .query("organizationApiKeys")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", organizationId)
      )
      .take(MAX_KEYS_READ);
    const activeKeys = keys.filter((key) => key.isActive);
    const [firstReport, lastSeen] = await Promise.all([
      findFirstReport(ctx, organizationId),
      findLastSeen(ctx, organizationId),
    ]);
    return {
      expectedHost:
        activeKeys.find((key) => key.allowedDomains?.length)
          ?.allowedDomains?.[0] ?? null,
      firstReport,
      lastSeen,
      publicKeyActive: activeKeys.length > 0,
      refusedHost: activeKeys.length
        ? await findRefusedHost(ctx, organizationId, activeKeys)
        : null,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      expectedHost: v.union(v.string(), v.null()),
      firstReport: v.union(
        v.null(),
        v.object({
          at: v.number(),
          feedbackId: v.id("feedback"),
          hasScreenshot: v.boolean(),
          host: v.union(v.string(), v.null()),
          sdkVersion: v.union(v.string(), v.null()),
          title: v.string(),
        })
      ),
      lastSeen: v.union(
        v.null(),
        v.object({
          at: v.number(),
          host: v.string(),
          sdkVersion: v.union(v.string(), v.null()),
        })
      ),
      publicKeyActive: v.boolean(),
      refusedHost: v.union(
        v.null(),
        v.object({ at: v.number(), host: v.string() })
      ),
    })
  ),
});

export const recordRefusal = internalMutation({
  args: { host: v.string(), organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await recordRefusedHost(ctx, args);
    return null;
  },
  returns: v.null(),
});
