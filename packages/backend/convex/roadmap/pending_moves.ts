import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { findStageOrSuccessor } from "../organizations/stages/successor";
import type { FeedbackStatusValue } from "../shared/validators";

/** Requests one release can carry; also the most moves one publish makes. */
export const MAX_REQUESTS_PER_RELEASE = 200;

/** Where a request stood: its stage, the phase of that stage, and when it was finished. */
export interface StagePosition {
  completedAt?: number;
  organizationStatusId?: Id<"organizationStatuses">;
  status: FeedbackStatusValue;
}

export const positionOf = (feedback: Doc<"feedback">): StagePosition => ({
  completedAt: feedback.completedAt,
  organizationStatusId: feedback.organizationStatusId,
  status: feedback.status,
});

const originOf = (pending: Doc<"pendingStageMoves">): StagePosition => ({
  completedAt: pending.fromCompletedAt,
  organizationStatusId: pending.fromStatusId,
  status: pending.fromStatus,
});

export const isSameStage = (from: StagePosition, to: StagePosition): boolean =>
  from.organizationStatusId === undefined
    ? from.status === to.status
    : from.organizationStatusId === to.organizationStatusId;

const findPendingMove = (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Doc<"pendingStageMoves"> | null> =>
  ctx.db
    .query("pendingStageMoves")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .unique();

const forgetMove = async (
  ctx: MutationCtx,
  pending: Doc<"pendingStageMoves">
): Promise<void> => {
  const job = await ctx.db.system.get(pending.jobId);
  if (job?.state.kind === "pending") {
    await ctx.scheduler.cancel(pending.jobId);
  }
  await ctx.db.delete(pending._id);
};

/**
 * The stage people outside the team last heard about. Clears the pending move,
 * so whoever calls this has to tell them about the new stage.
 */
export const takeAnnouncedStage = async (
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<StagePosition> => {
  const pending = await findPendingMove(ctx, feedback._id);
  if (!pending) {
    return positionOf(feedback);
  }
  await forgetMove(ctx, pending);
  return originOf(pending);
};

/** Tells nobody yet: the move settles after `delayMs`, or never if undone. */
export const holdMove = async (
  ctx: MutationCtx,
  move: {
    actorId: string;
    delayMs: number;
    feedback: Doc<"feedback">;
    from: StagePosition;
    releaseId?: Id<"releases">;
  }
): Promise<void> => {
  const jobId = await ctx.scheduler.runAfter(
    move.delayMs,
    internal.feedback.roadmap_moves.settle,
    { feedbackId: move.feedback._id }
  );
  await ctx.db.insert("pendingStageMoves", {
    actorId: move.actorId,
    feedbackId: move.feedback._id,
    fromCompletedAt: move.from.completedAt,
    fromStatus: move.from.status,
    fromStatusId: move.from.organizationStatusId,
    jobId,
    organizationId: move.feedback.organizationId,
    releaseId: move.releaseId,
  });
};

/** What a settled move has to tell, or null when it was undone or replaced. */
export const takeSettledMove = async (
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<{
  actorId: string;
  from: StagePosition;
  movedAt: number;
  releaseId?: Id<"releases">;
} | null> => {
  const pending = await findPendingMove(ctx, feedbackId);
  if (!pending) {
    return null;
  }
  await ctx.db.delete(pending._id);
  return {
    actorId: pending.actorId,
    from: originOf(pending),
    movedAt: pending._creationTime,
    releaseId: pending.releaseId,
  };
};

/**
 * Where a request can go back to. Its stage may have changed phase or may be
 * gone: then the stage that took over counts, or null when nobody knows one.
 */
const wayBackTo = async (
  ctx: QueryCtx,
  from: StagePosition
): Promise<StagePosition | null> => {
  if (!from.organizationStatusId) {
    return from;
  }
  const stage = await findStageOrSuccessor(ctx, from.organizationStatusId);
  if (!stage) {
    return null;
  }
  const status = stage.semanticStatus;
  const finishedAt =
    status === "completed" ? (from.completedAt ?? Date.now()) : undefined;
  return {
    completedAt: status === from.status ? from.completedAt : finishedAt,
    organizationStatusId: stage._id,
    status,
  };
};

/** Puts the requests a publish moved back where they were. Nobody was told. */
export const undoReleaseMoves = async (
  ctx: MutationCtx,
  releaseId: Id<"releases">
): Promise<void> => {
  const moves = await ctx.db
    .query("pendingStageMoves")
    .withIndex("by_release", (q) => q.eq("releaseId", releaseId))
    .take(MAX_REQUESTS_PER_RELEASE);
  for (const pending of moves) {
    await forgetMove(ctx, pending);
    const position = await wayBackTo(ctx, originOf(pending));
    if (position && (await ctx.db.get(pending.feedbackId))) {
      await ctx.db.patch(pending.feedbackId, {
        completedAt: position.completedAt,
        organizationStatusId: position.organizationStatusId,
        status: position.status,
        updatedAt: Date.now(),
      });
    }
  }
};
