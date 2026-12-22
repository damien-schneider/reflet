import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { deleteScreenshotRecord } from "./screenshots";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const FEEDBACK_INDEXED_TABLES = [
  "feedbackVotes",
  "comments",
  "feedbackTags",
  "releaseFeedback",
  "feedbackSubscriptions",
  "milestoneFeedback",
  "activityLogs",
  "feedbackTriageRuns",
] as const;

async function deleteFeedbackIndexedRows(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<void> {
  for (const table of FEEDBACK_INDEXED_TABLES) {
    const rows = await ctx.db
      .query(table)
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
      .collect();
    for (const row of rows) {
      await ctx.db.delete(row._id);
    }
  }
}

async function deleteDuplicatePairs(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<void> {
  const pairs = [
    ...(await ctx.db
      .query("duplicatePairs")
      .withIndex("by_feedback_a", (q) => q.eq("feedbackIdA", feedbackId))
      .collect()),
    ...(await ctx.db
      .query("duplicatePairs")
      .withIndex("by_feedback_b", (q) => q.eq("feedbackIdB", feedbackId))
      .collect()),
  ];
  for (const pair of pairs) {
    await ctx.db.delete(pair._id);
  }
}

/** Delete a feedback item and every row that only exists because of it. */
export async function purgeFeedback(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<void> {
  await deleteFeedbackIndexedRows(ctx, feedbackId);
  await deleteDuplicatePairs(ctx, feedbackId);

  const screenshots = await ctx.db
    .query("feedbackScreenshots")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .collect();
  for (const screenshot of screenshots) {
    await deleteScreenshotRecord(ctx, screenshot);
  }

  const notifications = await ctx.db
    .query("notifications")
    .filter((q) => q.eq(q.field("feedbackId"), feedbackId))
    .collect();
  for (const notification of notifications) {
    await ctx.db.delete(notification._id);
  }

  await ctx.db.delete(feedbackId);
}

/**
 * Permanently delete feedback items that have been soft-deleted for more than 30 days.
 * This runs as a cron job and performs cascade deletion of all related data.
 */
export const permanentlyDeleteOldFeedback = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - THIRTY_DAYS_MS;

    const deletedFeedback = await ctx.db
      .query("feedback")
      .filter((q) =>
        q.and(
          q.neq(q.field("deletedAt"), undefined),
          q.lt(q.field("deletedAt"), cutoff)
        )
      )
      .collect();

    for (const feedback of deletedFeedback) {
      await purgeFeedback(ctx, feedback._id);
    }
  },
});
