import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { feedbackNotificationUrl } from "../feedback/notification_url";
import { mayHearAbout } from "../feedback/public_projection";
import { nonUserActorName } from "../shared/actors";
import { movedTitle } from "./told_words";

/** Why the author of a request does not hear about a stage change. */
export type AuthorNotTold =
  "cannot_open" | "is_mover" | "no_account" | "request_deleted";

/**
 * The account a stage change is told to. The app says beforehand who will hear
 * about a move, so this is the only place that decides it.
 */
export const accountToldOfMove = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  moverId: string
): Promise<{ userId: string } | { why: AuthorNotTold }> => {
  const { authorId, deletedAt } = feedback;
  if (
    !authorId ||
    authorId.startsWith("anonymous:") ||
    nonUserActorName(authorId)
  ) {
    return { why: "no_account" };
  }
  if (authorId === moverId) {
    return { why: "is_mover" };
  }
  if (deletedAt) {
    return { why: "request_deleted" };
  }
  return (await mayHearAbout(ctx, feedback, authorId))
    ? { userId: authorId }
    : { why: "cannot_open" };
};

/** Tells the feedback's author, in the app and by push, that someone else moved it to a new status. */
export const notifyAuthorOfStatusChange = async (
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  change: {
    actorId: string;
    organizationStatusId: Id<"organizationStatuses">;
    /** The release whose publishing moved it. */
    releaseId?: Id<"releases">;
  }
): Promise<void> => {
  const told = await accountToldOfMove(ctx, feedback, change.actorId);
  const column = await ctx.db.get(change.organizationStatusId);
  if (!("userId" in told && column)) {
    return;
  }
  const title = movedTitle(column.name);
  const message = feedback.title;
  await ctx.db.insert("notifications", {
    createdAt: Date.now(),
    feedbackId: feedback._id,
    isRead: false,
    message,
    organizationId: feedback.organizationId,
    releaseId: change.releaseId,
    title,
    type: "status_change",
    userId: told.userId,
  });
  await ctx.scheduler.runAfter(
    0,
    internal.notifications.push.sendPushNotification,
    {
      message,
      title,
      type: "status_change",
      url: await feedbackNotificationUrl(ctx, feedback, told.userId),
      userId: told.userId,
    }
  );
};
