import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { pendingPairs } from "../duplicates/pairs";
import { countPendingReviews } from "../organizations/waiting";
import { requireOrgMember } from "../shared/access";
import { nonUserActorName } from "../shared/actors";
import { isWaitingForAnswer, teamIdsOf } from "./first_answer";
import { participantKey } from "./voting/participant";
import { hasStoredCounters } from "./voting/vote_counts";

const OPEN_STATUSES = [
  "open",
  "under_review",
  "planned",
  "in_progress",
] as const;

const MAX_PER_STATUS = 1000;
const MAX_REQUESTS_WITH_VOTES = 1500;
const MAX_VOTES = 6000;
/** Older requests only store for minus against, so read a few votes more. */
const UNCOUNTED_VOTES = 20;
/** Older requests whose history has to be read to know if they were answered. */
const MAX_HISTORY_LOOKUPS = 300;

const requestSummary = v.object({
  /** True for a very large workspace: every number is then "at least". */
  isPartial: v.boolean(),
  /** Not shipped, closed, merged or deleted. */
  open: v.number(),
  /** Pairs that read alike and nobody decided on. */
  pairs: v.number(),
  /** Everybody who asked for or voted on an open request, counted once. */
  people: v.number(),
  /** Waiting for approval. Stops at 100. */
  toReview: v.number(),
  /** Still without a first answer from the team. */
  waiting: v.number(),
});

async function openRequests(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<{ isPartial: boolean; requests: Doc<"feedback">[] }> {
  const byStatus = await Promise.all(
    OPEN_STATUSES.map((status) =>
      ctx.db
        .query("feedback")
        .withIndex("by_org_status", (q) =>
          q.eq("organizationId", organizationId).eq("status", status)
        )
        .order("desc")
        .take(MAX_PER_STATUS)
    )
  );
  return {
    isPartial: byStatus.some((requests) => requests.length === MAX_PER_STATUS),
    requests: byStatus
      .flat()
      .filter((request) => !(request.deletedAt || request.isMerged)),
  };
}

const votesToRead = (request: Doc<"feedback">): number =>
  hasStoredCounters(request)
    ? (request.upvoteCount ?? 0) + (request.downvoteCount ?? 0)
    : Math.abs(request.voteCount) + UNCOUNTED_VOTES;

const askerOf = (request: Doc<"feedback">): string | undefined => {
  const { authorId, externalUserId } = request;
  const isMachine = authorId !== undefined && nonUserActorName(authorId);
  return isMachine
    ? undefined
    : participantKey({ externalUserId, userId: authorId });
};

async function peopleBehind(
  ctx: QueryCtx,
  requests: Doc<"feedback">[]
): Promise<{ count: number; isPartial: boolean }> {
  let budget = MAX_VOTES;
  const reads = requests
    .slice(0, MAX_REQUESTS_WITH_VOTES)
    .map((request) => {
      const limit = Math.min(votesToRead(request), budget);
      budget -= limit;
      return { limit, request };
    })
    .filter(({ limit }) => limit > 0);
  const votes = await Promise.all(
    reads.map(({ limit, request }) =>
      ctx.db
        .query("feedbackVotes")
        .withIndex("by_feedback", (q) => q.eq("feedbackId", request._id))
        .take(limit)
    )
  );
  const people = new Set([
    ...requests.map(askerOf),
    ...votes.flat().map(participantKey),
  ]);
  people.delete(undefined);
  return {
    count: people.size,
    isPartial: budget === 0 || requests.length > MAX_REQUESTS_WITH_VOTES,
  };
}

async function countWaiting(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  requests: Doc<"feedback">[]
): Promise<{ count: number; isPartial: boolean }> {
  const teamIds = await teamIdsOf(ctx, organizationId);
  const counted = requests.filter(hasStoredCounters);
  const older = requests.filter((request) => !hasStoredCounters(request));
  const waits = await Promise.all(
    [...counted, ...older.slice(0, MAX_HISTORY_LOOKUPS)].map((request) =>
      isWaitingForAnswer(ctx, request, teamIds)
    )
  );
  return {
    count: waits.filter(Boolean).length,
    isPartial: older.length > MAX_HISTORY_LOOKUPS,
  };
}

/** "37 open requests from 139 people. 3 wait for a first answer." */
export const summary = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof requestSummary>> => {
    const { organizationId } = args;
    await requireOrgMember(ctx, organizationId);
    const open = await openRequests(ctx, organizationId);
    const [people, waiting, pairs, toReview] = await Promise.all([
      peopleBehind(ctx, open.requests),
      countWaiting(ctx, organizationId, open.requests),
      pendingPairs(ctx, organizationId),
      countPendingReviews(ctx, organizationId),
    ]);
    return {
      isPartial: open.isPartial || people.isPartial || waiting.isPartial,
      open: open.requests.length,
      pairs: pairs.length,
      people: people.count,
      toReview,
      waiting: waiting.count,
    };
  },
  returns: requestSummary,
});
