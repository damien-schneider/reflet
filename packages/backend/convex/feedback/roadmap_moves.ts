import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalMutation, mutation } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { accountToldOfMove } from "../notifications/status_change";
import { currentNeighbours, orderForDrop } from "../roadmap/lane_order";
import { requireOrgMember } from "../shared/access";
import { moveFeedbackQuietly, settleQuietMove } from "./status_change";

/** How long an undo has before the author, GitHub and webhooks hear of a move. */
export const SETTLE_DELAY_MS = 8000;

const dropFields = {
  afterId: v.optional(v.id("feedback")),
  beforeId: v.optional(v.id("feedback")),
};

const undoArgs = v.object({
  ...dropFields,
  feedbackId: v.id("feedback"),
  organizationStatusId: v.id("organizationStatuses"),
});

const wayBack = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<typeof undoArgs.type | null> =>
  feedback.organizationStatusId
    ? {
        ...(await currentNeighbours(ctx, feedback)),
        feedbackId: feedback._id,
        organizationStatusId: feedback.organizationStatusId,
      }
    : null;

const personTold = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  moverId: string
): Promise<{ name: string | null } | null> => {
  const told = await accountToldOfMove(ctx, feedback, moverId);
  if (!("userId" in told)) {
    return null;
  }
  const account = await authComponent.getAnyUserById(ctx, told.userId);
  return { name: account?.name ?? null };
};

/**
 * Puts a request in a stage, at the place it was dropped. Any member may. The
 * move shows at once; its author, GitHub and webhooks hear about it a few
 * seconds later, and hear nothing when `undo` is called again before that.
 */
export const moveOnRoadmap = mutation({
  args: {
    ...dropFields,
    feedbackId: v.id("feedback"),
    organizationStatusId: v.id("organizationStatuses"),
  },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback || feedback.deletedAt) {
      throw new ConvexError("Request not found");
    }
    const { user } = await requireOrgMember(ctx, feedback.organizationId);
    const undo = await wayBack(ctx, feedback);

    const moved = await moveFeedbackQuietly(ctx, feedback, {
      change: {
        actorId: user._id,
        organizationStatusId: args.organizationStatusId,
        source: "user",
      },
      delayMs: SETTLE_DELAY_MS,
    });
    await ctx.db.patch(feedback._id, {
      roadmapOrder: await orderForDrop(
        ctx,
        { _id: feedback._id, laneId: args.organizationStatusId },
        args
      ),
    });
    return {
      moved,
      notifies: moved ? await personTold(ctx, feedback, user._id) : null,
      undo,
    };
  },
  returns: v.object({
    /** False when only the place inside the stage changed. */
    moved: v.boolean(),
    /** Who gets a notification in a few seconds. Null for nobody. */
    notifies: v.union(
      v.object({ name: v.union(v.string(), v.null()) }),
      v.null()
    ),
    /** Call `moveOnRoadmap` with these to put the request back. */
    undo: v.union(undoArgs, v.null()),
  }),
});

export const settle = internalMutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    await settleQuietMove(ctx, args.feedbackId);
    return null;
  },
  returns: v.null(),
});
