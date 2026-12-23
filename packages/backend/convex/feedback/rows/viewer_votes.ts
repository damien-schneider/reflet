import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { votesBy } from "../voting/toggle_vote";
import type { VoteType } from "../voting/vote_counts";

const MAX_RECENT_VOTES = 2000;

/**
 * What one person voted on the given requests. Reads their own latest votes
 * instead of every vote of every request, and only looks a request up on its own
 * for somebody with more votes than that.
 */
export async function votesOfViewer(
  ctx: QueryCtx,
  userId: string | undefined,
  requests: Doc<"feedback">[]
): Promise<ReadonlyMap<Id<"feedback">, VoteType>> {
  if (!userId) {
    return new Map();
  }
  const recent = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .order("desc")
    .take(MAX_RECENT_VOTES);
  const votes = new Map(
    recent.map((vote) => [vote.feedbackId, vote.voteType] as const)
  );
  if (recent.length < MAX_RECENT_VOTES) {
    return votes;
  }
  for (const request of requests.filter((item) => !votes.has(item._id))) {
    const [vote] = await votesBy(ctx, request._id, { userId });
    if (vote) {
      votes.set(request._id, vote.voteType);
    }
  }
  return votes;
}
