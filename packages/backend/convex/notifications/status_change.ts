import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { nonUserActorName } from "../shared/actors";
import { publicFeedbackPath } from "./new_feedback";

/** Tells the feedback's author, in the app and by push, that someone else moved it to a new status. */
export const notifyAuthorOfStatusChange = async (
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  change: {
    actorId: string;
    organizationStatusId: Id<"organizationStatuses">;
  }
): Promise<void> => {
  const { authorId } = feedback;
  if (
    !authorId ||
    authorId === change.actorId ||
    feedback.deletedAt ||
    authorId.startsWith("anonymous:") ||
    nonUserActorName(authorId)
  ) {
    return;
  }
  const column = await ctx.db.get(change.organizationStatusId);
  const organization = await ctx.db.get(feedback.organizationId);
  if (!(column && organization)) {
    return;
  }
  const title = `Your feedback is now ${column.name}`;
  const message = feedback.title;
  await ctx.db.insert("notifications", {
    createdAt: Date.now(),
    feedbackId: feedback._id,
    isRead: false,
    message,
    title,
    type: "status_change",
    userId: authorId,
  });
  await ctx.scheduler.runAfter(
    0,
    internal.notifications.push.sendPushNotification,
    {
      message,
      title,
      type: "status_change",
      url: publicFeedbackPath(organization.slug, feedback._id),
      userId: authorId,
    }
  );
};
