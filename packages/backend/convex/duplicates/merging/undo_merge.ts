import { ConvexError } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import type { VoteCounts } from "../../feedback/voting/vote_counts";
import {
  countsWith,
  storedVotes,
  voteCountsOf,
} from "../../feedback/voting/vote_counts";
import { isMergeable } from "../pairs";
import type { MergePair } from "./transfer";
import { followsOf, votesOn } from "./transfer";

const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

type Merge = Doc<"mergeHistory">;

/** Merges from before the moved rows were remembered cannot be taken back. */
export const undoableUntil = (merge: Merge): number | null =>
  merge.insertedVoteIds && merge.undoneAt === undefined
    ? merge.mergedAt + UNDO_WINDOW_MS
    : null;

/**
 * The two requests of a merge that can still be undone. A later merge into the
 * same request settled its votes against these ones, so only the latest can go.
 */
export async function undoableMerge(
  ctx: QueryCtx,
  merge: Merge
): Promise<MergePair | null> {
  const deadline = undoableUntil(merge);
  if (deadline === null || Date.now() >= deadline) {
    return null;
  }
  const [source, target] = await Promise.all([
    ctx.db.get(merge.sourceFeedbackId),
    ctx.db.get(merge.targetFeedbackId),
  ]);
  const isStillMerged =
    source?.mergedIntoId === merge.targetFeedbackId && !source.deletedAt;
  if (!(source && isStillMerged && isMergeable(target))) {
    return null;
  }
  const merges = ctx.db
    .query("mergeHistory")
    .withIndex("by_target", (q) => q.eq("targetFeedbackId", target._id))
    .order("desc");
  for await (const latest of merges) {
    if (latest.undoneAt === undefined) {
      return latest._id === merge._id ? { source, target } : null;
    }
  }
  return null;
}

async function takePeopleBack(
  ctx: MutationCtx,
  merge: Merge,
  target: Doc<"feedback">
): Promise<VoteCounts> {
  const addedVotes = new Set(merge.insertedVoteIds);
  const addedFollows = new Set(merge.insertedSubscriptionIds);
  const [votes, follows] = await Promise.all([
    votesOn(ctx, target._id),
    followsOf(ctx, target._id),
  ]);
  let counts = await voteCountsOf(ctx, target);
  for (const vote of votes) {
    if (addedVotes.has(vote._id)) {
      await ctx.db.delete(vote._id);
      counts = countsWith(counts, { by: -1, voteType: vote.voteType });
    }
  }
  for (const row of follows) {
    if (addedFollows.has(row._id)) {
      await ctx.db.delete(row._id);
    }
  }
  return counts;
}

/** Splits two requests again: everyone the merge moved goes back. */
export async function undoMergeOf(
  ctx: MutationCtx,
  merge: Merge,
  undoneBy: string
): Promise<void> {
  const pair = await undoableMerge(ctx, merge);
  if (!pair) {
    throw new ConvexError("This merge can no longer be undone");
  }
  const { source, target } = pair;
  const counts = await takePeopleBack(ctx, merge, target);

  const now = Date.now();
  await ctx.db.patch(target._id, { ...storedVotes(counts), updatedAt: now });
  await ctx.db.patch(source._id, {
    isMerged: undefined,
    mergedIntoId: undefined,
    updatedAt: now,
  });
  await ctx.db.patch(merge._id, { undoneAt: now, undoneBy });

  const duplicate = merge.pairId ? await ctx.db.get(merge.pairId) : null;
  if (duplicate) {
    await ctx.db.patch(duplicate._id, {
      resolvedAt: undefined,
      resolvedBy: undefined,
      status: "pending",
    });
  }
}
