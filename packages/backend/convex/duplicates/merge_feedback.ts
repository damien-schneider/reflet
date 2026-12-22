import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { settledFirstAnswer } from "../feedback/first_answer";
import { storedVotes } from "../feedback/voting/vote_counts";
import type { MergePair } from "./merging/transfer";
import { planTransfer, transferPeople } from "./merging/transfer";
import { isMergeable, pairBetween } from "./pairs";

export interface MergeRequest {
  mergedBy: string;
  organizationId: Id<"organizations">;
  pairId?: Id<"duplicatePairs">;
  sourceFeedbackId: Id<"feedback">;
  targetFeedbackId: Id<"feedback">;
}

async function requireMergeable(
  ctx: MutationCtx,
  request: MergeRequest
): Promise<MergePair> {
  if (request.sourceFeedbackId === request.targetFeedbackId) {
    throw new ConvexError("Pick another request to merge into.");
  }
  const source = await ctx.db.get(request.sourceFeedbackId);
  const target = await ctx.db.get(request.targetFeedbackId);
  if (
    source?.organizationId !== request.organizationId ||
    target?.organizationId !== request.organizationId
  ) {
    throw new ConvexError("Feedback not found");
  }
  if (!(isMergeable(source) && isMergeable(target))) {
    throw new ConvexError("One of the two was deleted or merged already.");
  }
  return { source, target };
}

/** The pair this merge settles, also when it was started from two requests. */
async function pairToSettle(
  ctx: MutationCtx,
  request: MergeRequest
): Promise<Doc<"duplicatePairs"> | undefined> {
  const { pairId, sourceFeedbackId, targetFeedbackId } = request;
  if (!pairId) {
    return await pairBetween(ctx, sourceFeedbackId, targetFeedbackId);
  }
  const pair = await ctx.db.get(pairId);
  const isTheirs =
    pair?.organizationId === request.organizationId &&
    new Set([
      pair.feedbackIdA,
      pair.feedbackIdB,
      sourceFeedbackId,
      targetFeedbackId,
    ]).size === 2;
  if (!isTheirs) {
    throw new ConvexError("Duplicate pair does not match these feedback items");
  }
  return pair;
}

/**
 * The one merge path, shared by the dashboard and the admin HTTP API: moves
 * votes and subscriptions onto the target, records history, marks the source
 * merged and resolves the duplicate pair.
 */
export async function mergeFeedbackInto(
  ctx: MutationCtx,
  request: MergeRequest
): Promise<Id<"mergeHistory">> {
  const { source, target } = await requireMergeable(ctx, request);
  const pair = await pairToSettle(ctx, request);
  const plan = await planTransfer(ctx, { source, target });
  const inserted = await transferPeople(ctx, plan, target._id);

  const now = Date.now();
  await ctx.db.patch(target._id, {
    ...storedVotes(plan.result),
    ...(await settledFirstAnswer(ctx, target)),
    updatedAt: now,
  });
  await ctx.db.patch(source._id, {
    isMerged: true,
    mergedIntoId: target._id,
    updatedAt: now,
  });
  if (pair) {
    await ctx.db.patch(pair._id, {
      resolvedAt: now,
      resolvedBy: request.mergedBy,
      status: "merged",
    });
  }
  return await ctx.db.insert("mergeHistory", {
    ...inserted,
    mergedAt: now,
    mergedBy: request.mergedBy,
    organizationId: request.organizationId,
    pairId: pair?._id,
    sourceDescription: source.description,
    sourceFeedbackId: source._id,
    sourceStatus: source.status,
    sourceTitle: source.title,
    sourceVoteCount: source.voteCount,
    targetFeedbackId: target._id,
  });
}
