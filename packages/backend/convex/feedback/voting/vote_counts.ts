import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

const MAX_COUNTED_DOWNVOTES = 5000;

export type VoteType = Doc<"feedbackVotes">["voteType"];

export interface VoteCounts {
  downvoteCount: number;
  upvoteCount: number;
}

/** The counters of a new request: its author's own vote, or none yet. */
export const startingVotes = (upvotes: 0 | 1) => ({
  downvoteCount: 0,
  upvoteCount: upvotes,
  voteCount: upvotes,
});

/**
 * Requests from before the counters existed have none until someone votes or
 * the backfill reaches them.
 */
export const hasStoredCounters = (
  feedback: Pick<Doc<"feedback">, "downvoteCount" | "upvoteCount">
): boolean =>
  feedback.upvoteCount !== undefined && feedback.downvoteCount !== undefined;

/** For and against. A request without counters only has its few "against" read. */
export async function voteCountsOf(
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<VoteCounts> {
  const { downvoteCount, upvoteCount } = feedback;
  if (upvoteCount !== undefined && downvoteCount !== undefined) {
    return { downvoteCount, upvoteCount };
  }
  const against = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_feedback_type", (q) =>
      q.eq("feedbackId", feedback._id).eq("voteType", "downvote")
    )
    .take(MAX_COUNTED_DOWNVOTES);
  return {
    downvoteCount: against.length,
    upvoteCount: Math.max(0, feedback.voteCount + against.length),
  };
}

export const countsWith = (
  counts: VoteCounts,
  change: { by: 1 | -1; voteType: VoteType }
): VoteCounts =>
  change.voteType === "upvote"
    ? { ...counts, upvoteCount: Math.max(0, counts.upvoteCount + change.by) }
    : {
        ...counts,
        downvoteCount: Math.max(0, counts.downvoteCount + change.by),
      };

/** What a request stores, with `voteCount` always for minus against. */
export const storedVotes = (counts: VoteCounts) => ({
  ...counts,
  voteCount: counts.upvoteCount - counts.downvoteCount,
});
