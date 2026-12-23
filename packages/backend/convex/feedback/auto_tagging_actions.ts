import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { internalAction } from "../_generated/server";
import {
  evaluateFeedbackTriage,
  isTriageConfigured,
} from "./triage_evaluation";
import { triageScopeValidator } from "./triage_scope";

const TRIAGE_BATCH_SIZE = 8;

interface TriageFailure {
  error: string;
  feedbackId: Id<"feedback">;
}

export const processAutoTagging = internalAction({
  args: { feedbackId: v.id("feedback") },
  handler: async (
    ctx,
    args
  ): Promise<{ success: boolean; reason?: string; tagCount: number }> => {
    const data = await ctx.runQuery(
      internal.feedback.auto_tagging.getFeedbackForAutoTagging,
      { feedbackId: args.feedbackId }
    );

    if (!data?.feedback) {
      return { reason: "Feedback not found", success: false, tagCount: 0 };
    }

    const { feedback, tags } = data;
    const runId = await ctx.runMutation(internal.feedback.triage_runs.start, {
      feedbackId: args.feedbackId,
      input: { description: feedback.description, title: feedback.title },
      tags: tags.map((tag) => ({
        _id: tag._id,
        description: tag.description,
        name: tag.name,
      })),
    });

    if (!isTriageConfigured()) {
      await ctx.runMutation(internal.feedback.triage_runs.fail, {
        error: "OPENROUTER_API_KEY is not set",
        runId,
      });
      return {
        reason: "OPENROUTER_API_KEY is not set; triage is required for tagging",
        success: false,
        tagCount: 0,
      };
    }

    let applied: boolean;
    let tagCount: number;
    try {
      const triage = await evaluateFeedbackTriage({
        description: feedback.description,
        tags,
        title: feedback.title,
      });
      applied = await ctx.runMutation(internal.feedback.triage_runs.complete, {
        answers: triage.answers,
        junk: triage.junk,
        needsReview: triage.needsReview,
        runId,
        tagIds: triage.tagIds,
        usefulness: triage.usefulness,
      });
      tagCount = triage.tagIds.length;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await ctx.runMutation(internal.feedback.triage_runs.fail, {
        error: message,
        runId,
      });
      return {
        reason: `Triage failed: ${message}`,
        success: false,
        tagCount: 0,
      };
    }
    return applied
      ? { success: true, tagCount }
      : {
          reason: "Input changed or a newer analysis superseded this run",
          success: false,
          tagCount: 0,
        };
  },
  returns: v.object({
    reason: v.optional(v.string()),
    success: v.boolean(),
    tagCount: v.number(),
  }),
});

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, index * size + size)
  );

/** Null when the request was triaged. */
async function triageRequest(
  ctx: ActionCtx,
  feedbackId: Id<"feedback">
): Promise<TriageFailure | null> {
  try {
    const result = await ctx.runAction(
      internal.feedback.auto_tagging_actions.processAutoTagging,
      { feedbackId }
    );
    return result.success
      ? null
      : { error: result.reason ?? "Unknown error", feedbackId };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : String(err),
      feedbackId,
    };
  }
}

export const processBulkAutoTagging = internalAction({
  args: {
    jobId: v.id("autoTaggingJobs"),
    organizationId: v.id("organizations"),
    scope: triageScopeValidator,
  },
  handler: async (
    ctx,
    args
  ): Promise<{ processed: number; failed: number }> => {
    const { jobId } = args;
    const { updateJobProgress } = internal.feedback.auto_tagging_jobs;
    const targetIds: Id<"feedback">[] = await ctx.runQuery(
      internal.feedback.auto_tagging.getFeedbackIdsForTriage,
      { organizationId: args.organizationId, scope: args.scope }
    );
    const progress = { failedItems: 0, processedItems: 0, successfulItems: 0 };
    await ctx.runMutation(updateJobProgress, {
      ...progress,
      jobId,
      status: "processing",
      totalItems: targetIds.length,
    });

    try {
      for (const batch of chunk(targetIds, TRIAGE_BATCH_SIZE)) {
        const outcomes = await Promise.all(
          batch.map((feedbackId) => triageRequest(ctx, feedbackId))
        );
        const errors = outcomes.filter((outcome) => outcome !== null);
        progress.failedItems += errors.length;
        progress.processedItems += batch.length;
        progress.successfulItems += batch.length - errors.length;
        await ctx.runMutation(updateJobProgress, {
          ...progress,
          errors,
          jobId,
        });
      }
    } finally {
      const hasOnlyFailures =
        progress.failedItems > 0 && progress.failedItems === targetIds.length;
      await ctx.runMutation(updateJobProgress, {
        ...progress,
        jobId,
        status: hasOnlyFailures ? "failed" : "completed",
      });
    }

    return {
      failed: progress.failedItems,
      processed: progress.processedItems,
    };
  },
  returns: v.object({ failed: v.number(), processed: v.number() }),
});
