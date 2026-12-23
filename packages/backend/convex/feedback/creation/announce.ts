import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { emitWebhookEvent } from "../../webhooks/mutations";
import { isFeedbackPublishable } from "../property_values";

/**
 * When webhooks heard about a request. One that is public was announced, also
 * when that happened before the date was kept.
 */
export const announcedAtOf = (feedback: Doc<"feedback">): number | undefined =>
  feedback.announcedAt ??
  (isFeedbackPublishable(feedback) ? feedback.createdAt : undefined);

/** Sends `feedback.created` once, however often a request is approved again. */
export async function announceCreated(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<void> {
  if (feedback.announcedAt !== undefined) {
    return;
  }
  await ctx.db.patch(feedback._id, { announcedAt: Date.now() });
  await emitWebhookEvent(ctx, {
    event: "feedback.created",
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
}
