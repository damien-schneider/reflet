import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { settleNewFeedbackAlert } from "../notifications/new_feedback";
import { afterApproval } from "./after_create";
import { firstReplyAt, teamIdsOf } from "./first_answer";
import { isPublicationUpToTeam, publicationState } from "./property_values";

function describeDecision(options: {
  canModerate: boolean;
  withhold: boolean;
  isApproved: boolean;
  isHeldForReply: boolean;
  feedback: Doc<"feedback">;
}) {
  if (!options.canModerate) {
    return `Preserved ${publicationState(options.feedback)}; human audience and approval decisions are preserved`;
  }
  if (options.withhold) {
    return "Held pending for publication review; JEV suggests rejection";
  }
  if (options.isApproved) {
    return "Automatically approved under the project publication policy";
  }
  if (options.isHeldForReply) {
    return "Left pending; the team replied to it, and those replies would go public with it";
  }
  return "Kept pending; the project requires human publication approval";
}

/** Members write on a waiting request while only their team can read it. */
async function hasTeamReply(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<boolean> {
  if (feedback.commentCount === 0) {
    return false;
  }
  const teamIds = await teamIdsOf(ctx, feedback.organizationId);
  return (await firstReplyAt(ctx, feedback, teamIds)) !== undefined;
}

export async function decidePublication(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  options: { run: Doc<"feedbackTriageRuns">; withhold: boolean }
) {
  const canModerate =
    options.run.applyModeration &&
    !feedback.isInternal &&
    !isPublicationUpToTeam(feedback);
  const organization = await ctx.db.get(feedback.organizationId);
  const mayPublish =
    canModerate &&
    !(options.withhold || organization?.feedbackSettings?.requireApproval);
  const isHeldForReply = mayPublish && (await hasTeamReply(ctx, feedback));
  const isApproved = canModerate
    ? mayPublish && !isHeldForReply
    : feedback.isApproved;
  return {
    decision: describeDecision({
      canModerate,
      feedback,
      isApproved,
      isHeldForReply,
      withhold: options.withhold,
    }),
    isApproved,
  };
}

export async function applyPolicyWithoutVerdict(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  run: Doc<"feedbackTriageRuns">
) {
  const { decision, isApproved } = await decidePublication(ctx, feedback, {
    run,
    withhold: false,
  });
  if (isApproved !== feedback.isApproved) {
    await ctx.db.patch(feedback._id, { isApproved, updatedAt: Date.now() });
    if (isApproved) {
      await afterApproval(ctx, feedback._id);
    }
  }
  await settleNewFeedbackAlert(
    ctx,
    { ...feedback, isApproved },
    { junk: false }
  );
  return decision;
}

export async function retriageEditedSubmission(
  ctx: MutationCtx,
  run: Doc<"feedbackTriageRuns">
) {
  if (!run.applyModeration) {
    return;
  }
  await ctx.scheduler.runAfter(
    0,
    internal.feedback.auto_tagging_actions.processAutoTagging,
    { feedbackId: run.feedbackId }
  );
}
