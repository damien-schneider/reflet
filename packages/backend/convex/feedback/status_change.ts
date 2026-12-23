import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { findGithubConnection } from "../integrations/github/find_connection";
import { notifyAuthorOfStatusChange } from "../notifications/status_change";
import type { StagePosition } from "../roadmap/pending_moves";
import {
  holdMove,
  isSameStage,
  positionOf,
  takeAnnouncedStage,
  takeSettledMove,
} from "../roadmap/pending_moves";
import type { FeedbackStatusValue } from "../shared/validators";
import { emitWebhookEvent } from "../webhooks/mutations";
import { recordStageAnswer } from "./first_answer";
import { resolveStatusTarget } from "./status_target";
import { isFinishedStatus } from "./status_utils";

export type StatusChangeSource =
  "user" | "api" | "ai" | "github" | "release" | "stale" | "agent";

export interface StatusChange {
  actorId: string;
  /** Set when the author has already been told about this same move. */
  authorKnows?: boolean;
  details?: Record<string, unknown>;
  organizationStatusId?: Id<"organizationStatuses"> | null;
  source: StatusChangeSource;
  status?: FeedbackStatusValue;
}

async function scheduleGithubSideEffects(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  status: FeedbackStatusValue
): Promise<void> {
  if (isFinishedStatus(status)) {
    const linkedIssue = await ctx.db
      .query("githubIssues")
      .withIndex("by_reflet_feedback", (q) =>
        q.eq("refletFeedbackId", feedback._id)
      )
      .first();
    if (linkedIssue?.state === "open") {
      await ctx.scheduler.runAfter(
        0,
        internal.integrations.github.issue_promote.closeIssue,
        {
          issueId: linkedIssue._id,
          stateReason: status === "completed" ? "completed" : "not_planned",
        }
      );
    }
    return;
  }

  if (feedback.githubIssueId || !feedback.isApproved) {
    return;
  }
  const connection = await findGithubConnection(ctx, feedback.organizationId);
  const promotesOnThisStatus =
    connection?.promoteTrigger === "on_status" &&
    connection.promoteStatus === status;
  if (promotesOnThisStatus) {
    await ctx.scheduler.runAfter(
      0,
      internal.integrations.github.issue_promote.promoteFeedback,
      { feedbackId: feedback._id, organizationId: feedback.organizationId }
    );
  }
}

function completedAtFor(
  feedback: Doc<"feedback">,
  status: FeedbackStatusValue,
  now: number
): number | undefined {
  if (status !== "completed") {
    return;
  }
  return feedback.status === "completed" ? feedback.completedAt : now;
}

async function patchStage(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  change: StatusChange
): Promise<StagePosition | null> {
  const target = await resolveStatusTarget(ctx, feedback, change);
  if (
    target.status === feedback.status &&
    target.organizationStatusId === feedback.organizationStatusId
  ) {
    return null;
  }
  const now = Date.now();
  const stage = {
    completedAt: completedAtFor(feedback, target.status, now),
    organizationStatusId: target.organizationStatusId,
    status: target.status,
  };
  await ctx.db.patch(feedback._id, { ...stage, updatedAt: now });
  return stage;
}

/** Everything a stage change sets off: history, claim, GitHub, webhooks and the author. */
async function tellStageChange(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  move: {
    change: StatusChange;
    from: StagePosition;
    movedAt: number;
    releaseId?: Id<"releases">;
  }
): Promise<void> {
  const { change, from, movedAt } = move;
  const { organizationStatusId, status } = feedback;
  if (isFinishedStatus(status)) {
    await ctx.db.patch(feedback._id, {
      claimedAt: undefined,
      claimedBy: undefined,
    });
  }
  await ctx.db.insert("activityLogs", {
    action: "status_changed",
    authorId: change.actorId,
    createdAt: movedAt,
    details: JSON.stringify({
      claimedBy: feedback.claimedBy,
      newStatus: status,
      oldStatus: from.status,
      source: change.source,
      ...change.details,
    }),
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
  await recordStageAnswer(ctx, feedback, {
    actorId: change.actorId,
    at: movedAt,
  });
  if (from.status !== status) {
    await scheduleGithubSideEffects(ctx, feedback, status);
  }
  await emitWebhookEvent(ctx, {
    event: "feedback.status_changed",
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
  if (organizationStatusId && !change.authorKnows) {
    await notifyAuthorOfStatusChange(ctx, feedback, {
      actorId: change.actorId,
      organizationStatusId,
      releaseId: move.releaseId,
    });
  }
}

/** A request back where it stood was finished when it was, not just now. */
const restoreFinishDate = (
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  from: StagePosition
): Promise<void> =>
  ctx.db.patch(feedback._id, { completedAt: from.completedAt });

/** Moves a request and tells everybody at once. */
export async function changeFeedbackStatus(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  change: StatusChange
): Promise<boolean> {
  const stage = await patchStage(ctx, feedback, change);
  if (!stage) {
    return false;
  }
  const from = await takeAnnouncedStage(ctx, feedback);
  if (isSameStage(from, stage)) {
    await restoreFinishDate(ctx, feedback, from);
  } else {
    await tellStageChange(
      ctx,
      { ...feedback, ...stage },
      { change, from, movedAt: Date.now() }
    );
  }
  return true;
}

/**
 * Moves a request now and tells everybody after `delayMs`. Moving it back
 * before then restores it as it was, and nobody hears about either move.
 */
export async function moveFeedbackQuietly(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  move: {
    change: StatusChange;
    delayMs: number;
    releaseId?: Id<"releases">;
  }
): Promise<boolean> {
  const stage = await patchStage(ctx, feedback, move.change);
  if (!stage) {
    return false;
  }
  const from = await takeAnnouncedStage(ctx, feedback);
  if (isSameStage(from, stage)) {
    await restoreFinishDate(ctx, feedback, from);
    return true;
  }
  await holdMove(ctx, {
    actorId: move.change.actorId,
    delayMs: move.delayMs,
    feedback,
    from,
    releaseId: move.releaseId,
  });
  return true;
}

/** Tells everybody about a held move, unless it was undone in the meantime. */
export async function settleQuietMove(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<void> {
  const move = await takeSettledMove(ctx, feedbackId);
  const feedback = await ctx.db.get(feedbackId);
  if (
    !(move && feedback) ||
    feedback.deletedAt ||
    isSameStage(move.from, positionOf(feedback))
  ) {
    return;
  }
  await tellStageChange(ctx, feedback, {
    change: {
      actorId: move.actorId,
      source: move.releaseId ? "release" : "user",
    },
    from: move.from,
    movedAt: move.movedAt,
    releaseId: move.releaseId,
  });
}
