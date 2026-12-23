import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export async function archiveFeedback(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
) {
  const now = Date.now();
  await ctx.db.patch(feedbackId, { deletedAt: now, updatedAt: now });
}

/**
 * Takes a request back out of the trash. One that was rejected waits for a
 * decision again, otherwise it would come back to a list that hides it.
 */
export async function restoreFromArchive(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
) {
  await ctx.db.patch(feedbackId, {
    deletedAt: undefined,
    publicationRejectedAt: undefined,
    updatedAt: Date.now(),
  });
}
