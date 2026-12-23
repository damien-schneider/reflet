import type { Infer } from "convex/values";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { changeFeedbackStatus } from "../feedback/status_change";
import { isFinishedStatus } from "../feedback/status_utils";
import { feedbackStatus } from "../shared/validators";
import { findStageOrSuccessor } from "./stages/successor";

const MOVE_BATCH_SIZE = 50;
const SYNC_BATCH_SIZE = 200;
const MAX_DRAFTS_READ = 200;

type Status = Doc<"organizationStatuses">["semanticStatus"];

interface PhaseChange {
  semanticStatus: Status;
  statusId: Id<"organizationStatuses">;
}

/**
 * The requests of a stage follow it into its new phase. They stay where they
 * are on the board, so nobody is told.
 */
export const movePhaseOfRequests = async (
  ctx: MutationCtx,
  { semanticStatus, statusId }: PhaseChange
): Promise<void> => {
  const requests = await ctx.db
    .query("feedback")
    .withIndex("by_org_status_id", (q) =>
      q.eq("organizationStatusId", statusId)
    )
    .filter((q) => q.neq(q.field("status"), semanticStatus))
    .take(SYNC_BATCH_SIZE);
  const now = Date.now();
  for (const request of requests) {
    await ctx.db.patch(request._id, {
      ...(isFinishedStatus(semanticStatus)
        ? { claimedAt: undefined, claimedBy: undefined }
        : {}),
      completedAt:
        semanticStatus === "completed"
          ? (request.completedAt ?? now)
          : undefined,
      status: semanticStatus,
      updatedAt: now,
    });
  }
  if (requests.length === SYNC_BATCH_SIZE) {
    await ctx.scheduler.runAfter(
      0,
      internal.organizations.status_requests.continuePhaseChange,
      { semanticStatus, statusId }
    );
  }
};

export const continuePhaseChange = internalMutation({
  args: {
    semanticStatus: feedbackStatus,
    statusId: v.id("organizationStatuses"),
  },
  handler: async (ctx, args) => {
    const stage = await ctx.db.get(args.statusId);
    if (stage?.semanticStatus === args.semanticStatus) {
      await movePhaseOfRequests(ctx, args);
    }
    return null;
  },
  returns: v.null(),
});

const stageHandover = v.object({
  actorId: v.string(),
  fromStatusId: v.id("organizationStatuses"),
  source: v.optional(v.union(v.literal("api"), v.literal("user"))),
  toStatusId: v.id("organizationStatuses"),
});

export const handOverRequests = async (
  ctx: MutationCtx,
  handover: Infer<typeof stageHandover>
): Promise<void> => {
  const requests = await ctx.db
    .query("feedback")
    .withIndex("by_org_status_id", (q) =>
      q.eq("organizationStatusId", handover.fromStatusId)
    )
    .take(MOVE_BATCH_SIZE);
  for (const request of requests) {
    await changeFeedbackStatus(ctx, request, {
      actorId: handover.actorId,
      organizationStatusId: handover.toStatusId,
      source: handover.source ?? "user",
    });
  }
  if (requests.length === MOVE_BATCH_SIZE) {
    await ctx.scheduler.runAfter(
      0,
      internal.organizations.status_requests.continueHandover,
      handover
    );
  }
};

export const continueHandover = internalMutation({
  args: stageHandover.fields,
  handler: async (ctx, args) => {
    // The stage they were on their way to can be deleted between two batches.
    const target = await findStageOrSuccessor(ctx, args.toStatusId);
    if (target) {
      await handOverRequests(ctx, { ...args, toStatusId: target._id });
    }
    return null;
  },
  returns: v.null(),
});

/** Scheduled releases that would move requests to a removed stage use its replacement. */
export const repointScheduledReleases = async (
  ctx: MutationCtx,
  stages: {
    from: Doc<"organizationStatuses">;
    toId: Id<"organizationStatuses">;
  }
): Promise<void> => {
  const drafts = await ctx.db
    .query("releases")
    .withIndex("by_published", (q) =>
      q
        .eq("organizationId", stages.from.organizationId)
        .eq("publishedAt", undefined)
    )
    .take(MAX_DRAFTS_READ);
  for (const { _id, announcement } of drafts) {
    if (announcement?.moveRequestsTo === stages.from._id) {
      await ctx.db.patch(_id, {
        announcement: { ...announcement, moveRequestsTo: stages.toId },
      });
    }
  }
};
