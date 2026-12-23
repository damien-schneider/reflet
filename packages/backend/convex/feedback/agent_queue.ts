import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internalMutation, internalQuery } from "../_generated/server";
import { agentActorId } from "../shared/actors";
import { apiError } from "../shared/api_errors";
import { feedbackStatus } from "../shared/validators";
import { shapeFeedbackDetail } from "./api_public_list";
import { feedbackDetailValidator } from "./detail_validator";
import { claimEndAction, latestStageLog } from "./stage_log";
import { changeFeedbackStatus } from "./status_change";

export const CLAIM_TTL_MS = 2 * 60 * 60 * 1000;
const DEFAULT_QUEUE_LIMIT = 10;
/** Oldest requests looked at per stage; far more than a team keeps open. */
const QUEUE_SCAN_LIMIT = 1000;
const PRIORITY_RANK: Record<
  NonNullable<Doc<"feedback">["priority"]>,
  number
> = {
  critical: 4,
  high: 3,
  low: 1,
  medium: 2,
  none: 0,
};
const DEFAULT_QUEUE_STATUSES: Doc<"feedback">["status"][] = [
  "open",
  "under_review",
  "planned",
];

const queueFilterArgs = {
  limit: v.optional(v.number()),
  organizationId: v.id("organizations"),
  statuses: v.optional(v.array(feedbackStatus)),
  tagIds: v.optional(v.array(v.id("tags"))),
};

interface QueueFilter {
  limit?: number;
  organizationId: Id<"organizations">;
  statuses?: Doc<"feedback">["status"][];
  tagIds?: Id<"tags">[];
}

/** Work waiting for a review holds its claim for as long as the review takes. */
export function hasOpenPullRequest(feedback: Doc<"feedback">): boolean {
  return feedback.linkedPullRequest?.state === "open";
}

export function claimIsLive(feedback: Doc<"feedback">, now: number): boolean {
  return (
    feedback.claimedBy !== undefined &&
    (hasOpenPullRequest(feedback) ||
      (feedback.claimedAt ?? 0) > now - CLAIM_TTL_MS)
  );
}

// Session-derived feedback is a member's internal note, never agent work.
export function isAgentQueueEligible(feedback: Doc<"feedback">): boolean {
  return (
    !(feedback.deletedAt || feedback.isMerged) &&
    feedback.sessionProposalId === undefined
  );
}

function priorityRank(feedback: Doc<"feedback">): number {
  return PRIORITY_RANK[feedback.priority ?? "none"];
}

function compareQueueOrder(a: Doc<"feedback">, b: Doc<"feedback">): number {
  return (
    priorityRank(b) - priorityRank(a) ||
    b.voteCount - a.voteCount ||
    a.createdAt - b.createdAt
  );
}

async function hasAnyTag(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  tagIds: Set<Id<"tags">>
): Promise<boolean> {
  const links = await ctx.db
    .query("feedbackTags")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .collect();
  return links.some((link) => tagIds.has(link.tagId));
}

/** The requests agents get next, in the order they get them. */
export async function pickNext(
  ctx: QueryCtx,
  filter: QueueFilter
): Promise<Doc<"feedback">[]> {
  const now = Date.now();
  const statuses = new Set(
    filter.statuses?.length ? filter.statuses : DEFAULT_QUEUE_STATUSES
  );
  const tagIds = new Set(filter.tagIds ?? []);

  const byStatus = await Promise.all(
    [...statuses].map((status) =>
      ctx.db
        .query("feedback")
        .withIndex("by_org_status", (q) =>
          q.eq("organizationId", filter.organizationId).eq("status", status)
        )
        .take(QUEUE_SCAN_LIMIT)
    )
  );
  const eligible = byStatus
    .flat()
    .filter(
      (feedback) =>
        (feedback.isApproved || feedback.isInternal) &&
        isAgentQueueEligible(feedback) &&
        !claimIsLive(feedback, now)
    );
  const tagged =
    tagIds.size === 0
      ? eligible
      : (
          await Promise.all(
            eligible.map(async (feedback) =>
              (await hasAnyTag(ctx, feedback._id, tagIds)) ? feedback : null
            )
          )
        ).filter((feedback) => feedback !== null);

  return tagged
    .sort(compareQueueOrder)
    .slice(0, filter.limit ?? DEFAULT_QUEUE_LIMIT);
}

async function claim(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  claimedBy: string
) {
  const now = Date.now();
  const latest = await latestStageLog(ctx, feedback._id);
  await ctx.db.patch(feedback._id, {
    claimedAt: now,
    claimedBy,
    updatedAt: now,
  });
  await changeFeedbackStatus(ctx, feedback, {
    actorId: agentActorId(claimedBy),
    // Its author heard "in progress" when the claim that ran out was made.
    authorKnows: latest?.action === claimEndAction("expired"),
    details: { previousOrganizationStatusId: feedback.organizationStatusId },
    source: "agent",
    status: "in_progress",
  });
  await ctx.scheduler.runAfter(
    CLAIM_TTL_MS,
    internal.feedback.agent_claim_expiry.release,
    { claimedAt: now, feedbackId: feedback._id }
  );
  const claimed = await ctx.db.get(feedback._id);
  if (!claimed) {
    throw apiError("not_found", "Feedback not found");
  }
  return await shapeFeedbackDetail(ctx, claimed, {
    includePrivateContext: true,
  });
}

export const nextFeedback = internalQuery({
  args: queueFilterArgs,
  handler: async (ctx, args) => {
    const items = await pickNext(ctx, args);
    return await Promise.all(
      items.map((feedback) =>
        shapeFeedbackDetail(ctx, feedback, { includePrivateContext: true })
      )
    );
  },
  returns: v.array(feedbackDetailValidator),
});

export const claimNext = internalMutation({
  args: { ...queueFilterArgs, claimedBy: v.string() },
  handler: async (ctx, args) => {
    const [feedback] = await pickNext(ctx, { ...args, limit: 1 });
    if (!feedback) {
      return null;
    }
    return await claim(ctx, feedback, args.claimedBy);
  },
  returns: v.union(v.null(), feedbackDetailValidator),
});

export const claimFeedback = internalMutation({
  args: {
    claimedBy: v.string(),
    feedbackId: v.id("feedback"),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (
      !feedback ||
      feedback.organizationId !== args.organizationId ||
      feedback.deletedAt
    ) {
      throw apiError("not_found", "Feedback not found");
    }
    if (!isAgentQueueEligible(feedback)) {
      throw apiError(
        "conflict",
        feedback.isMerged
          ? "Feedback was merged into another post"
          : "Feedback from a session proposal isn’t available to agents"
      );
    }
    const claimedByOther =
      claimIsLive(feedback, Date.now()) &&
      feedback.claimedBy !== args.claimedBy;
    if (claimedByOther) {
      throw apiError(
        "conflict",
        `Feedback is already claimed by ${feedback.claimedBy}`
      );
    }
    return await claim(ctx, feedback, args.claimedBy);
  },
  returns: feedbackDetailValidator,
});
