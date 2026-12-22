import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

/** The stage itself, or the one that took over when it was deleted. */
export const findStageOrSuccessor = async (
  ctx: QueryCtx,
  stageId: Id<"organizationStatuses">
): Promise<Doc<"organizationStatuses"> | null> => {
  const stage = await ctx.db.get(stageId);
  if (stage) {
    return stage;
  }
  const removed = await ctx.db
    .query("removedStages")
    .withIndex("by_stage", (q) => q.eq("stageId", stageId))
    .first();
  return removed ? await findStageOrSuccessor(ctx, removed.successorId) : null;
};
