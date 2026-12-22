import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { query } from "../../_generated/server";
import { getOrgTier } from "../../billing/org_subscription";
import { PLAN_LIMITS } from "../../billing/plan_limits";
import { isOrgMemberViewer } from "../../shared/access";
import type { AudienceCount } from "./audience_count";
import { countAudience } from "./audience_count";
import { announcedRequestIds } from "./linked_requests";

const MAX_REPORTED_EMAILS = 4000;

const subscribersBlockedBy = v.union(
  v.literal("plan"),
  v.literal("already_sent"),
  v.literal("no_subscribers"),
  v.null()
);

const requestersBlockedBy = v.union(
  v.literal("plan"),
  v.literal("already_sent"),
  v.literal("no_requests"),
  v.literal("nobody_reachable"),
  v.null()
);

const releaseAudience = v.object({
  /** Split of `requesters` by the strongest reason each person has. */
  byReason: v.object({
    author: v.number(),
    follower: v.number(),
    voter: v.number(),
  }),
  /** People counted in both `requesters` and `subscribers`. They get one email. */
  inBoth: v.number(),
  /** More people than were counted: show the numbers as "at least". */
  isPartial: v.boolean(),
  linkedRequestCount: v.number(),
  /** Set once the emails of this release left. They never leave twice. */
  notifiedAt: v.union(v.number(), v.null()),
  /** Addresses reached by "tell the people who asked". */
  requesters: v.number(),
  requestersBlockedBy,
  /** Addresses reached by "email the subscribers". */
  subscribers: v.number(),
  subscribersBlockedBy,
  /** Addresses reached with both on, each counted once. */
  total: v.number(),
  /** People who asked and get no email. */
  unreachable: v.object({
    noVerifiedEmail: v.number(),
    turnedOff: v.number(),
  }),
});

const memberRelease = async (
  ctx: QueryCtx,
  releaseId: Id<"releases">
): Promise<Doc<"releases"> | null> => {
  const release = await ctx.db.get(releaseId);
  return release && (await isOrgMemberViewer(ctx, release.organizationId))
    ? release
    : null;
};

const blockedBeforeCounting = async (
  ctx: QueryCtx,
  release: Doc<"releases">
): Promise<"already_sent" | "plan" | null> => {
  if (release.notifiedAt !== undefined) {
    return "already_sent";
  }
  const tier = await getOrgTier(ctx, release.organizationId);
  return PLAN_LIMITS[tier].releaseEmails ? null : "plan";
};

const whyNoRequester = (
  count: AudienceCount,
  requestCount: number
): Infer<typeof requestersBlockedBy> => {
  if (requestCount === 0) {
    return "no_requests";
  }
  return count.requesters === 0 ? "nobody_reachable" : null;
};

/**
 * Members; null for anybody else. Who publishing this release emails, counted
 * with the same reader that sends. On Free the numbers say who Pro would tell.
 */
export const getAudience = query({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await memberRelease(ctx, args.releaseId);
    if (!release) {
      return null;
    }
    const requestIds = await announcedRequestIds(ctx, release);
    const count = await countAudience(ctx, {
      organizationId: release.organizationId,
      requestIds,
    });
    const blockedBy = await blockedBeforeCounting(ctx, release);
    const { author, follower, voter } = count.byReason;
    return {
      byReason: { author, follower, voter },
      inBoth: count.inBoth,
      isPartial: count.isPartial,
      linkedRequestCount: requestIds.length,
      notifiedAt: release.notifiedAt ?? null,
      requesters: count.requesters,
      requestersBlockedBy:
        blockedBy ?? whyNoRequester(count, requestIds.length),
      subscribers: count.subscribers,
      subscribersBlockedBy:
        blockedBy ??
        (count.subscribers === 0 ? ("no_subscribers" as const) : null),
      total: count.total,
      unreachable: {
        noVerifiedEmail: count.unreachable.no_verified_email,
        turnedOff: count.unreachable.turned_off,
      },
    };
  },
  returns: v.union(releaseAudience, v.null()),
});

const releaseReport = v.object({
  bounced: v.number(),
  clicked: v.number(),
  delivered: v.number(),
  isPartial: v.boolean(),
  notifiedAt: v.union(v.number(), v.null()),
  opened: v.number(),
  sent: v.number(),
});

/**
 * Members; null for anybody else. What became of the emails of one release.
 * Openings are only known when the email provider tracks them.
 */
export const getReport = query({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await memberRelease(ctx, args.releaseId);
    if (!release) {
      return null;
    }
    const emails = await ctx.db
      .query("emailSendLog")
      .withIndex("by_release", (q) => q.eq("releaseId", release._id))
      .take(MAX_REPORTED_EMAILS + 1);
    const counted = emails.slice(0, MAX_REPORTED_EMAILS);
    const clicked = counted.filter((email) => email.clickedAt);
    const opened = counted.filter((email) => email.openedAt ?? email.clickedAt);
    const delivered = counted.filter(
      (email) => email.deliveredAt ?? email.openedAt ?? email.clickedAt
    );
    return {
      bounced: counted.filter((email) => email.status === "bounced").length,
      clicked: clicked.length,
      delivered: delivered.length,
      isPartial: emails.length > MAX_REPORTED_EMAILS,
      notifiedAt: release.notifiedAt ?? null,
      opened: opened.length,
      sent: Math.max(release.sentCount ?? 0, counted.length),
    };
  },
  returns: v.union(releaseReport, v.null()),
});
