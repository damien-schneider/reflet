import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";

const BATCH_SIZE = 100;

interface RepairPageResult {
  isDone: boolean;
  repaired: number;
}

/**
 * One-off repair. Removing or switching a vote used to leave
 * `feedback.voteCount` behind, so the stored count drifted from the votes.
 * Recomputes it as upvotes minus downvotes from `feedbackVotes`, one page per
 * run, and schedules the next page. Re-running it changes nothing once counts
 * match. Start it with `{ cursor: null }`.
 */
export const repairVoteCounts = internalMutation({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, args): Promise<RepairPageResult> => {
    const page = await ctx.db
      .query("feedback")
      .paginate({ cursor: args.cursor, numItems: BATCH_SIZE });

    let repaired = 0;
    for (const feedback of page.page) {
      const votes = await ctx.db
        .query("feedbackVotes")
        .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
        .collect();
      const voteCount = votes.reduce(
        (sum, vote) => sum + (vote.voteType === "upvote" ? 1 : -1),
        0
      );
      if (voteCount !== feedback.voteCount) {
        await ctx.db.patch(feedback._id, { voteCount });
        repaired += 1;
      }
    }

    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.feedback.vote_count_repair.repairVoteCounts,
        { cursor: page.continueCursor }
      );
    }
    return { isDone: page.isDone, repaired };
  },
  returns: v.object({ isDone: v.boolean(), repaired: v.number() }),
});
