import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { goneError } from "../shared/gone";
import { requireRequestAdmin } from "./access/request";
import { afterApproval } from "./after_create";
import { archiveFeedback } from "./archive_feedback";
import { announcedAtOf } from "./creation/announce";
import type { PublicationState } from "./property_values";
import {
  isFeedbackPublishable,
  publicationState,
  waitsForApproval,
} from "./property_values";

export const publicationStateValidator = v.union(
  v.literal("internal"),
  v.literal("pending"),
  v.literal("approved"),
  v.literal("rejected")
);

const TO_DECIDE = "decide who sees a request";

export async function changePublication(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  decision: { state: PublicationState; actorId: string }
) {
  const now = Date.now();
  const updated = {
    ...feedback,
    isApproved: decision.state === "approved",
    isInternal: decision.state === "internal" || undefined,
    publicationRejectedAt: decision.state === "rejected" ? now : undefined,
    publicationReviewedAt: now,
    publicationReviewedBy: decision.actorId,
    reviewRequestedBy: undefined,
    updatedAt: now,
  };
  await ctx.db.patch(feedback._id, {
    announcedAt: announcedAtOf(feedback),
    isApproved: updated.isApproved,
    isInternal: updated.isInternal,
    publicationRejectedAt: updated.publicationRejectedAt,
    publicationReviewedAt: now,
    publicationReviewedBy: decision.actorId,
    reviewRequestedBy: undefined,
    updatedAt: now,
  });
  if (decision.state === "rejected") {
    await archiveFeedback(ctx, feedback._id);
  }
  await ctx.db.insert("activityLogs", {
    action: "publication_changed",
    authorId: decision.actorId,
    createdAt: now,
    details: JSON.stringify({
      current: decision.state,
      previous: publicationState(feedback),
    }),
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
  if (isFeedbackPublishable(updated) && !isFeedbackPublishable(feedback)) {
    await afterApproval(ctx, feedback._id);
  }
}

export const setState = mutation({
  args: { feedbackId: v.id("feedback"), state: publicationStateValidator },
  handler: async (ctx, args) => {
    const { feedback, user } = await requireRequestAdmin(
      ctx,
      args.feedbackId,
      TO_DECIDE
    );
    if (feedback.deletedAt) {
      throw goneError("request");
    }
    await changePublication(ctx, feedback, {
      actorId: user._id,
      state: args.state,
    });
    return null;
  },
  returns: v.null(),
});

/**
 * For many at once. One that somebody answered meanwhile keeps that answer, so
 * it says whether this one was approved.
 */
export const approveWaiting = mutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const { feedback, user } = await requireRequestAdmin(
      ctx,
      args.feedbackId,
      TO_DECIDE
    );
    if (!waitsForApproval(feedback)) {
      return false;
    }
    await changePublication(ctx, feedback, {
      actorId: user._id,
      state: "approved",
    });
    return true;
  },
  returns: v.boolean(),
});
