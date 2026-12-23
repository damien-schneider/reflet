import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { handOverRequests, repointScheduledReleases } from "../status_requests";

/** Deletes a stage. Its requests and scheduled releases go to `toStatusId`. */
export const removeStage = async (
  ctx: MutationCtx,
  stage: Doc<"organizationStatuses">,
  handover: {
    actorId: string;
    source: "api" | "user";
    toStatusId: Id<"organizationStatuses">;
  }
): Promise<void> => {
  const { toStatusId } = handover;
  await handOverRequests(ctx, { ...handover, fromStatusId: stage._id });
  await repointScheduledReleases(ctx, { from: stage, toId: toStatusId });
  await ctx.db.insert("removedStages", {
    organizationId: stage.organizationId,
    stageId: stage._id,
    successorId: toStatusId,
  });
  await ctx.db.delete(stage._id);
};
