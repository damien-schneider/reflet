import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { findGithubConnection } from "../integrations/github/find_connection";
import {
  awaitTriageBeforeAlert,
  notifyTeamOfNewFeedback,
} from "../notifications/new_feedback";
import { announceCreated } from "./creation/announce";
import { isFeedbackPublishable } from "./property_values";

/** Call it once the approval is stored: it reads the request as it is now. */
export async function afterApproval(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<void> {
  const feedback = await ctx.db.get(feedbackId);
  if (!(feedback && isFeedbackPublishable(feedback))) {
    return;
  }
  await announceCreated(ctx, feedback);

  if (feedback.githubIssueId) {
    return;
  }
  const connection = await findGithubConnection(ctx, feedback.organizationId);
  if (connection?.promoteTrigger === "on_create") {
    await ctx.scheduler.runAfter(
      0,
      internal.integrations.github.issue_promote.promoteFeedback,
      { feedbackId: feedback._id, organizationId: feedback.organizationId }
    );
  }
}

export async function scheduleAfterCreate(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">,
  options: { aiEnrichment: boolean; autoTagging: boolean }
): Promise<void> {
  await ctx.scheduler.runAfter(
    0,
    internal.duplicates.detection.findSimilarFeedback,
    { feedbackId }
  );
  if (options.autoTagging) {
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.auto_tagging_actions.processAutoTagging,
      { feedbackId }
    );
  }
  if (options.aiEnrichment) {
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.clarification.generateClarification,
      { feedbackId }
    );
  }

  const feedback = await ctx.db.get(feedbackId);
  if (!feedback) {
    return;
  }
  // Triage decides for requests nobody reviewed. A teammate's own is decided.
  const isReviewed = feedback.publicationReviewedAt !== undefined;
  if (options.autoTagging && !isReviewed) {
    await awaitTriageBeforeAlert(ctx, feedbackId);
    return;
  }
  await notifyTeamOfNewFeedback(ctx, feedback);
  if (feedback.isApproved) {
    await afterApproval(ctx, feedbackId);
  }
}
