import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/** Trashed or already-merged feedback can neither be merged nor offered as a duplicate. */
export const isMergeable = (
  feedback: Doc<"feedback"> | null
): feedback is Doc<"feedback"> =>
  feedback !== null && !(feedback.deletedAt || feedback.isMerged);

export interface MergeRequest {
  mergedBy: string;
  organizationId: Id<"organizations">;
  pairId?: Id<"duplicatePairs">;
  sourceFeedbackId: Id<"feedback">;
  targetFeedbackId: Id<"feedback">;
}

async function requireMergeableSource(
  ctx: MutationCtx,
  request: MergeRequest
): Promise<Doc<"feedback">> {
  if (request.sourceFeedbackId === request.targetFeedbackId) {
    throw new Error("Cannot merge feedback into itself");
  }
  const source = await ctx.db.get(request.sourceFeedbackId);
  const target = await ctx.db.get(request.targetFeedbackId);
  if (
    source?.organizationId !== request.organizationId ||
    target?.organizationId !== request.organizationId
  ) {
    throw new Error("Feedback not found");
  }
  if (!(isMergeable(source) && isMergeable(target))) {
    throw new Error("Feedback was deleted or already merged");
  }
  if (request.pairId) {
    const pair = await ctx.db.get(request.pairId);
    const pairIds = [pair?.feedbackIdA, pair?.feedbackIdB];
    const pairMatches =
      pair?.organizationId === request.organizationId &&
      pairIds.includes(source._id) &&
      pairIds.includes(target._id);
    if (!pairMatches) {
      throw new Error("Duplicate pair does not match these feedback items");
    }
  }
  return source;
}

async function transferVotes(
  ctx: MutationCtx,
  sourceId: Id<"feedback">,
  targetId: Id<"feedback">
): Promise<void> {
  const sourceVotes = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", sourceId))
    .collect();

  for (const vote of sourceVotes) {
    const { userId } = vote;
    const existingVote = userId
      ? await ctx.db
          .query("feedbackVotes")
          .withIndex("by_feedback_user", (q) =>
            q.eq("feedbackId", targetId).eq("userId", userId)
          )
          .first()
      : null;
    if (!existingVote) {
      await ctx.db.insert("feedbackVotes", {
        createdAt: vote.createdAt,
        externalUserId: vote.externalUserId,
        feedbackId: targetId,
        userId,
        voteType: vote.voteType,
      });
    }
  }

  const targetVotes = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", targetId))
    .collect();
  const upvotes = targetVotes.filter((v) => v.voteType === "upvote").length;
  const downvotes = targetVotes.filter((v) => v.voteType === "downvote").length;
  await ctx.db.patch(targetId, {
    updatedAt: Date.now(),
    voteCount: upvotes - downvotes,
  });
}

async function transferSubscriptions(
  ctx: MutationCtx,
  sourceId: Id<"feedback">,
  targetId: Id<"feedback">
): Promise<void> {
  const sourceSubscriptions = await ctx.db
    .query("feedbackSubscriptions")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", sourceId))
    .collect();

  for (const subscription of sourceSubscriptions) {
    const { userId } = subscription;
    const existing = userId
      ? await ctx.db
          .query("feedbackSubscriptions")
          .withIndex("by_feedback_user", (q) =>
            q.eq("feedbackId", targetId).eq("userId", userId)
          )
          .first()
      : null;
    if (!existing) {
      await ctx.db.insert("feedbackSubscriptions", {
        createdAt: subscription.createdAt,
        externalUserId: subscription.externalUserId,
        feedbackId: targetId,
        userId,
      });
    }
  }
}

/**
 * The one merge path, shared by the dashboard and the admin HTTP API: moves
 * votes and subscriptions onto the target, records history, marks the source
 * merged and resolves the duplicate pair.
 */
export async function mergeFeedbackInto(
  ctx: MutationCtx,
  request: MergeRequest
): Promise<void> {
  const source = await requireMergeableSource(ctx, request);
  const { sourceFeedbackId, targetFeedbackId } = request;

  await transferVotes(ctx, sourceFeedbackId, targetFeedbackId);
  await transferSubscriptions(ctx, sourceFeedbackId, targetFeedbackId);

  const now = Date.now();
  await ctx.db.insert("mergeHistory", {
    mergedAt: now,
    mergedBy: request.mergedBy,
    organizationId: request.organizationId,
    sourceDescription: source.description,
    sourceFeedbackId,
    sourceStatus: source.status,
    sourceTitle: source.title,
    sourceVoteCount: source.voteCount,
    targetFeedbackId,
  });
  await ctx.db.patch(sourceFeedbackId, {
    isMerged: true,
    mergedIntoId: targetFeedbackId,
    updatedAt: now,
  });
  if (request.pairId) {
    await ctx.db.patch(request.pairId, {
      resolvedAt: now,
      resolvedBy: request.mergedBy,
      status: "merged",
    });
  }
}
