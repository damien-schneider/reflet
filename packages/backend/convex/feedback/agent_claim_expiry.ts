import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { SYSTEM_ACTOR_ID } from "../shared/actors";
import { emitWebhookEvent } from "../webhooks/mutations";
import { CLAIM_TTL_MS, hasOpenPullRequest } from "./agent_queue";
import type { ClaimEnd, StageLogDetails } from "./stage_log";
import { claimEndAction, latestStageLog } from "./stage_log";
import { statusFieldsFor } from "./status_target";

const SWEEP_PAGE_SIZE = 50;
const LANDED_COMMENT_LOOKBACK = 50;

type Stage = Pick<Doc<"feedback">, "organizationStatusId" | "status">;

/** The column a claim took the request from, or one that means the same. */
async function columnBeforeClaim(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  log: StageLogDetails
): Promise<Stage | null> {
  if (!log.oldStatus) {
    return null;
  }
  const columnId = log.previousOrganizationStatusId
    ? ctx.db.normalizeId(
        "organizationStatuses",
        log.previousOrganizationStatusId
      )
    : null;
  const column = columnId ? await ctx.db.get(columnId) : null;
  if (
    column?.organizationId === feedback.organizationId &&
    column.semanticStatus === log.oldStatus
  ) {
    return { organizationStatusId: column._id, status: log.oldStatus };
  }
  return await statusFieldsFor(ctx, {
    organizationId: feedback.organizationId,
    status: log.oldStatus,
  });
}

/** Null when someone moved the request after the agent did: their choice stays. */
async function stageBeforeClaim(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<Stage | null> {
  if (feedback.deletedAt || feedback.isMerged) {
    return null;
  }
  const latest = await latestStageLog(ctx, feedback._id);
  if (
    latest?.action !== "status_changed" ||
    latest.details.source !== "agent" ||
    // Board moves reach the log a few seconds after they are made.
    latest.details.newStatus !== feedback.status
  ) {
    return null;
  }
  return await columnBeforeClaim(ctx, feedback, latest.details);
}

async function restoreStage(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  change: { actorId: string; source: string; stage: Stage }
): Promise<void> {
  const { stage } = change;
  await ctx.db.patch(feedback._id, {
    ...stage,
    ...(stage.status === "completed"
      ? { completedAt: feedback.claimedAt }
      : {}),
  });
  await ctx.db.insert("activityLogs", {
    action: "status_changed",
    authorId: change.actorId,
    createdAt: Date.now(),
    details: JSON.stringify({
      newStatus: stage.status,
      oldStatus: feedback.status,
      source: change.source,
    }),
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
  await emitWebhookEvent(ctx, {
    event: "feedback.status_changed",
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
}

/**
 * Ends an agent's claim. Unless the work landed, the request goes back to the
 * stage it was claimed from, without telling its author or GitHub: nothing
 * happened to it.
 */
export async function endClaim(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  outcome: { actorId: string; end: ClaimEnd }
): Promise<void> {
  const { claimedAt, claimedBy } = feedback;
  const source = claimEndAction(outcome.end);
  const stage =
    outcome.end === "landed" ? null : await stageBeforeClaim(ctx, feedback);
  await ctx.db.patch(feedback._id, {
    claimedAt: undefined,
    claimedBy: undefined,
    updatedAt: Date.now(),
  });
  if (stage) {
    await restoreStage(ctx, feedback, {
      actorId: outcome.actorId,
      source,
      stage,
    });
  }
  await ctx.db.insert("activityLogs", {
    action: source,
    authorId: outcome.actorId,
    createdAt: Date.now(),
    details: JSON.stringify({ claimedAt, claimedBy }),
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
}

/** Agents leave a comment with the team's key when their work is in. */
async function agentCommentedSinceClaim(
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<boolean> {
  const comments = await ctx.db
    .query("comments")
    .withIndex("by_feedback", (q) =>
      q
        .eq("feedbackId", feedback._id)
        .gt("_creationTime", feedback.claimedAt ?? 0)
    )
    .take(LANDED_COMMENT_LOOKBACK);
  return comments.some(
    (comment) =>
      comment.isOfficial && !comment.authorId && !comment.externalUserId
  );
}

async function expireClaim(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<void> {
  if (hasOpenPullRequest(feedback)) {
    return;
  }
  await endClaim(ctx, feedback, {
    actorId: SYSTEM_ACTOR_ID,
    end: (await agentCommentedSinceClaim(ctx, feedback)) ? "landed" : "expired",
  });
}

/** Runs when a claim's two hours are up. A renewed or ended claim is left alone. */
export const release = internalMutation({
  args: { claimedAt: v.number(), feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (feedback?.claimedAt === args.claimedAt) {
      await expireClaim(ctx, feedback);
    }
    return null;
  },
  returns: v.null(),
});

/**
 * Daily backstop: claims made before expiry was scheduled have no `release`
 * waiting for them. Safe to run at any time and as often as you like.
 */
export const releaseLapsed = internalMutation({
  args: {
    claimedBefore: v.optional(v.number()),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const claimedBefore = args.claimedBefore ?? Date.now() - CLAIM_TTL_MS;
    const lapsed = await ctx.db
      .query("feedback")
      .withIndex("by_claimed_at", (q) =>
        q.gt("claimedAt", 0).lt("claimedAt", claimedBefore)
      )
      .paginate({ cursor: args.cursor ?? null, numItems: SWEEP_PAGE_SIZE });
    for (const feedback of lapsed.page) {
      await expireClaim(ctx, feedback);
    }
    if (!lapsed.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.feedback.agent_claim_expiry.releaseLapsed,
        { claimedBefore, cursor: lapsed.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
