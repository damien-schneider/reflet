import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { isOrgMemberViewer, requireOrgAdmin } from "../shared/access";
import { endClaim } from "./agent_claim_expiry";
import {
  CLAIM_TTL_MS,
  claimIsLive,
  hasOpenPullRequest,
  pickNext,
} from "./agent_queue";
import type { StageLogDetails } from "./stage_log";
import { claimEndAction, readStageLog } from "./stage_log";

const MAX_CLAIMS = 50;
const NEXT_LIMIT = 5;
const RECENT_LIMIT = 10;
/** Stage changes of the week read back at most to find the agents' ones. */
const RECENT_SCAN_LIMIT = 200;
const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const priority = v.union(
  v.literal("critical"),
  v.literal("high"),
  v.literal("medium"),
  v.literal("low"),
  v.literal("none")
);

const claimedRequest = v.object({
  claimedAt: v.number(),
  claimedBy: v.string(),
  expiresAt: v.union(v.number(), v.null()),
  feedbackId: v.id("feedback"),
  priority,
  pullRequest: v.union(
    v.object({ number: v.number(), url: v.string() }),
    v.null()
  ),
  title: v.string(),
});

const queuedRequest = v.object({
  feedbackId: v.id("feedback"),
  priority,
  title: v.string(),
  voteCount: v.number(),
});

const recentWork = v.object({
  agent: v.string(),
  at: v.number(),
  feedbackId: v.id("feedback"),
  kind: v.union(
    v.literal("shipped"),
    v.literal("closed"),
    v.literal("expired"),
    v.literal("released")
  ),
  prNumber: v.union(v.number(), v.null()),
  prUrl: v.union(v.string(), v.null()),
  title: v.string(),
});

type ClaimedRequest = Infer<typeof claimedRequest>;
type RecentWork = Infer<typeof recentWork>;
type RecentKind = RecentWork["kind"];

async function listClaimed(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<ClaimedRequest[]> {
  const claims = await ctx.db
    .query("feedback")
    .withIndex("by_org_claimed_at", (q) =>
      q.eq("organizationId", organizationId).gt("claimedAt", 0)
    )
    .order("desc")
    .take(MAX_CLAIMS);
  const now = Date.now();
  return claims.flatMap((feedback) => {
    const { claimedAt, claimedBy, linkedPullRequest } = feedback;
    if (
      claimedAt === undefined ||
      claimedBy === undefined ||
      feedback.deletedAt ||
      !claimIsLive(feedback, now)
    ) {
      return [];
    }
    const isInReview = hasOpenPullRequest(feedback);
    return {
      claimedAt,
      claimedBy,
      expiresAt: isInReview ? null : claimedAt + CLAIM_TTL_MS,
      feedbackId: feedback._id,
      priority: feedback.priority ?? "none",
      pullRequest:
        isInReview && linkedPullRequest
          ? { number: linkedPullRequest.number, url: linkedPullRequest.url }
          : null,
      title: feedback.title,
    };
  });
}

function finishedKind(details: StageLogDetails): RecentKind | null {
  switch (details.newStatus) {
    case "completed":
      return "shipped";
    case "closed":
      return "closed";
    default:
      return null;
  }
}

async function recentLogs(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  options: { action: string; limit: number }
): Promise<Doc<"activityLogs">[]> {
  return await ctx.db
    .query("activityLogs")
    .withIndex("by_organization_action_created_at", (q) =>
      q
        .eq("organizationId", organizationId)
        .eq("action", options.action)
        .gt("createdAt", Date.now() - RECENT_WINDOW_MS)
    )
    .order("desc")
    .take(options.limit);
}

async function toRecentWork(
  ctx: QueryCtx,
  log: Doc<"activityLogs">,
  kind: RecentKind | null
): Promise<RecentWork | null> {
  const { claimedBy, prNumber, prUrl } = readStageLog(log);
  const feedback =
    kind && claimedBy && log.feedbackId
      ? await ctx.db.get(log.feedbackId)
      : null;
  if (!(feedback && kind && claimedBy) || feedback.deletedAt) {
    return null;
  }
  return {
    agent: claimedBy,
    at: log.createdAt,
    feedbackId: feedback._id,
    kind,
    prNumber: prNumber ?? null,
    prUrl: prUrl ?? null,
    title: feedback.title,
  };
}

async function listRecent(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<RecentWork[]> {
  const [stageChanges, expired, released] = await Promise.all([
    recentLogs(ctx, organizationId, {
      action: "status_changed",
      limit: RECENT_SCAN_LIMIT,
    }),
    recentLogs(ctx, organizationId, {
      action: claimEndAction("expired"),
      limit: RECENT_LIMIT,
    }),
    recentLogs(ctx, organizationId, {
      action: claimEndAction("released"),
      limit: RECENT_LIMIT,
    }),
  ]);
  const work = await Promise.all([
    ...stageChanges.map((log) =>
      toRecentWork(ctx, log, finishedKind(readStageLog(log)))
    ),
    ...expired.map((log) => toRecentWork(ctx, log, "expired")),
    ...released.map((log) => toRecentWork(ctx, log, "released")),
  ]);
  return work
    .filter((item) => item !== null)
    .sort((a, b) => b.at - a.at)
    .slice(0, RECENT_LIMIT);
}

/** What coding agents hold, what they get next, and what they did this week. */
export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return { claimed: [], next: [], recent: [] };
    }
    const [claimed, next, recent] = await Promise.all([
      listClaimed(ctx, args.organizationId),
      pickNext(ctx, {
        limit: NEXT_LIMIT,
        organizationId: args.organizationId,
      }),
      listRecent(ctx, args.organizationId),
    ]);
    return {
      claimed,
      next: next.map((feedback) => ({
        feedbackId: feedback._id,
        priority: feedback.priority ?? ("none" as const),
        title: feedback.title,
        voteCount: feedback.voteCount,
      })),
      recent,
    };
  },
  returns: v.object({
    claimed: v.array(claimedRequest),
    next: v.array(queuedRequest),
    recent: v.array(recentWork),
  }),
});

/** Puts a request an agent holds back in the queue. False when nobody holds it anymore. */
export const releaseClaim = mutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      throw new ConvexError("Request not found");
    }
    const { user } = await requireOrgAdmin(
      ctx,
      feedback.organizationId,
      "release a claim"
    );
    if (feedback.claimedAt === undefined) {
      return false;
    }
    await endClaim(ctx, feedback, { actorId: user._id, end: "released" });
    return true;
  },
  returns: v.boolean(),
});
