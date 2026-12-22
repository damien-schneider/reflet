import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import {
  feedbackDashboardPath,
  publicFeedbackPath,
} from "../../notifications/new_feedback";
import { nonUserActorName } from "../../shared/actors";
import { teamIdsOf } from "../first_answer";
import { isFeedbackPubliclyVisible } from "../public_projection";

const FOLLOWERS_PER_BATCH = 100;

interface Thread {
  comment: Doc<"comments">;
  feedback: Doc<"feedback">;
  organization: Doc<"organizations">;
  repliesTo: string | undefined;
  teamIds: ReadonlySet<string>;
}

const isAccount = (userId: string | undefined): userId is string =>
  userId !== undefined &&
  !userId.startsWith("anonymous:") &&
  nonUserActorName(userId) === undefined;

const isTeamReply = ({ comment, teamIds }: Thread): boolean =>
  comment.isOfficial ||
  (comment.authorId !== undefined && teamIds.has(comment.authorId));

/** Notes only ever reach the team, and a private request only who may open it. */
const mayBeTold = (thread: Thread, userId: string): boolean => {
  const { comment, feedback, organization, teamIds } = thread;
  if (teamIds.has(userId)) {
    return true;
  }
  return (
    !comment.isInternal &&
    (userId === feedback.authorId ||
      isFeedbackPubliclyVisible(organization, feedback))
  );
};

/** The author, the owner of the request and the person who gets a direct reply. */
function directRecipients(thread: Thread): ReadonlySet<string> {
  const { comment, feedback, repliesTo } = thread;
  const people = [feedback.authorId, feedback.assigneeId, repliesTo];
  return new Set(
    people
      .filter(isAccount)
      .filter(
        (userId) => userId !== comment.authorId && mayBeTold(thread, userId)
      )
  );
}

function titleFor(thread: Thread, userId: string): string {
  if (thread.comment.isInternal) {
    return "New team note";
  }
  switch (userId) {
    case thread.feedback.authorId:
      return "New comment on your feedback";
    case thread.repliesTo:
      return "New reply to your comment";
    case thread.feedback.assigneeId:
      return "New comment on a request you own";
    default:
      return "New reply on a request you follow";
  }
}

function messageFor(thread: Thread): string {
  const { comment, feedback, organization } = thread;
  if (comment.isInternal) {
    return `A teammate left a note on "${feedback.title}"`;
  }
  const who = isTeamReply(thread) ? organization.name : "Someone";
  return `${who} commented on "${feedback.title}"`;
}

async function tell(
  ctx: MutationCtx,
  thread: Thread,
  userId: string
): Promise<void> {
  const { feedback, organization, teamIds } = thread;
  const alert = {
    message: messageFor(thread),
    title: titleFor(thread, userId),
  };
  const path = teamIds.has(userId) ? feedbackDashboardPath : publicFeedbackPath;
  await ctx.db.insert("notifications", {
    createdAt: Date.now(),
    feedbackId: feedback._id,
    isRead: false,
    ...alert,
    type: "new_comment",
    userId,
  });
  await ctx.scheduler.runAfter(
    0,
    internal.notifications.push.sendPushNotification,
    {
      ...alert,
      type: "new_comment",
      url: path(organization.slug, feedback._id),
      userId,
    }
  );
}

async function threadOf(
  ctx: MutationCtx,
  comment: Doc<"comments">
): Promise<Thread | null> {
  const feedback = await ctx.db.get(comment.feedbackId);
  const organization = feedback
    ? await ctx.db.get(feedback.organizationId)
    : null;
  if (!(feedback && organization)) {
    return null;
  }
  const parent = comment.parentId ? await ctx.db.get(comment.parentId) : null;
  return {
    comment,
    feedback,
    organization,
    repliesTo: parent?.authorId,
    teamIds: await teamIdsOf(ctx, organization._id),
  };
}

/**
 * Tells the people a new comment concerns. A reply by the team, and a team
 * note, also reaches everyone who follows the request, in batches.
 */
export async function notifyOfComment(
  ctx: MutationCtx,
  comment: Doc<"comments">
): Promise<void> {
  const thread = await threadOf(ctx, comment);
  if (!thread) {
    return;
  }
  for (const userId of directRecipients(thread)) {
    await tell(ctx, thread, userId);
  }
  if (!isTeamReply(thread)) {
    return;
  }
  const follower = await ctx.db
    .query("feedbackSubscriptions")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", thread.feedback._id))
    .first();
  if (follower) {
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.thread.notify_comment.notifyFollowers,
      { commentId: comment._id, cursor: null }
    );
  }
}

export const notifyFollowers = internalMutation({
  args: {
    commentId: v.id("comments"),
    cursor: v.union(v.string(), v.null()),
  },
  handler: async (ctx, args) => {
    const comment = await ctx.db.get(args.commentId);
    const thread = comment ? await threadOf(ctx, comment) : null;
    if (!(comment && thread)) {
      return null;
    }
    const alreadyTold = directRecipients(thread);
    const followers = await ctx.db
      .query("feedbackSubscriptions")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", thread.feedback._id))
      .paginate({ cursor: args.cursor, numItems: FOLLOWERS_PER_BATCH });
    const userIds = new Set(
      followers.page.map((row) => row.userId).filter(isAccount)
    );
    for (const userId of userIds) {
      const isNews = userId !== comment.authorId && !alreadyTold.has(userId);
      if (isNews && mayBeTold(thread, userId)) {
        await tell(ctx, thread, userId);
      }
    }
    if (!followers.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.feedback.thread.notify_comment.notifyFollowers,
        { commentId: comment._id, cursor: followers.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
