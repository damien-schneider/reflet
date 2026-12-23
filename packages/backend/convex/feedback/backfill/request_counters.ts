import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import { settledFirstAnswer } from "../first_answer";
import { participantKey } from "../voting/participant";
import { voteCountsOf } from "../voting/vote_counts";

const REQUESTS_PER_RUN = 5;
const MAX_ROWS_PER_REQUEST = 2500;

/** Every row but the first one of the same person. */
function repeatedRows<Row extends Parameters<typeof participantKey>[0]>(
  rows: Row[]
): Row[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = participantKey(row);
    if (key === undefined) {
      return false;
    }
    const isRepeated = seen.has(key);
    seen.add(key);
    return isRepeated;
  });
}

const weightOf = (vote: Doc<"feedbackVotes">): number =>
  vote.voteType === "upvote" ? 1 : -1;

/** Merges used to give customers known through the widget a second vote. */
async function removeRepeatedVotes(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<number> {
  const votes = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .take(MAX_ROWS_PER_REQUEST);
  const repeated = repeatedRows(votes);
  for (const vote of repeated) {
    await ctx.db.delete(vote._id);
  }
  return repeated.reduce((sum, vote) => sum + weightOf(vote), 0);
}

async function removeRepeatedFollows(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<void> {
  const follows = await ctx.db
    .query("feedbackSubscriptions")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .take(MAX_ROWS_PER_REQUEST);
  for (const row of repeatedRows(follows)) {
    await ctx.db.delete(row._id);
  }
}

async function countNotes(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<number> {
  const comments = await ctx.db
    .query("comments")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .take(MAX_ROWS_PER_REQUEST);
  return comments.filter(
    ({ deletedAt, isInternal }) => isInternal && !deletedAt
  ).length;
}

async function settle(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<void> {
  const removed = await removeRepeatedVotes(ctx, feedback);
  await removeRepeatedFollows(ctx, feedback);
  const voteCount = feedback.voteCount - removed;
  const { downvoteCount } = await voteCountsOf(ctx, {
    ...feedback,
    downvoteCount: undefined,
    upvoteCount: undefined,
    voteCount,
  });
  await ctx.db.patch(feedback._id, {
    ...(await settledFirstAnswer(ctx, feedback)),
    downvoteCount,
    noteCount: await countNotes(ctx, feedback),
    upvoteCount: Math.max(0, voteCount + downvoteCount),
    voteCount,
  });
}

/**
 * Gives requests from before the counters their votes for and against, their
 * team notes and the date of their first answer, and removes votes and follows an old merge
 * counted twice. Safe to run again. Start it with no arguments; it continues by
 * itself until every request is done.
 */
export const run = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const page = await ctx.db.query("feedback").paginate({
      cursor: args.cursor ?? null,
      numItems: REQUESTS_PER_RUN,
    });
    for (const feedback of page.page) {
      await settle(ctx, feedback);
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.feedback.backfill.request_counters.run,
        { cursor: page.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
