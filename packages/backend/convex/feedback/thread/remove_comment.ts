import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { refreshFirstAnswer } from "../first_answer";
import { withoutItsWords } from "./deleted_comment";

const MAX_REPLIES = 1000;

type Comment = Doc<"comments">;

const repliesTo = (
  ctx: QueryCtx,
  commentId: Id<"comments">,
  limit: number
): Promise<Comment[]> =>
  ctx.db
    .query("comments")
    .withIndex("by_parent", (q) => q.eq("parentId", commentId))
    .take(limit);

const hasReplies = async (
  ctx: QueryCtx,
  commentId: Id<"comments">
): Promise<boolean> => (await repliesTo(ctx, commentId, 1)).length > 0;

/** The comment, the replies to it, the replies to those, and so on. */
async function withReplies(
  ctx: MutationCtx,
  comment: Comment
): Promise<Comment[]> {
  const thread = [comment];
  for (const { _id } of thread) {
    thread.push(...(await repliesTo(ctx, _id, MAX_REPLIES)));
  }
  return thread;
}

/** Keeps the counts and the first answer of the request true. */
async function forgetOnRequest(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  gone: Comment[]
): Promise<void> {
  const counted = gone.filter(({ deletedAt }) => !deletedAt);
  const notes = counted.filter(({ isInternal }) => isInternal);
  const replies = counted.filter(({ isInternal }) => !isInternal);
  await ctx.db.patch(feedback._id, {
    commentCount: Math.max(0, feedback.commentCount - replies.length),
    noteCount: Math.max(0, (feedback.noteCount ?? 0) - notes.length),
  });
  const heldFirstAnswer = replies.some(
    (item) => item.createdAt === feedback.firstAnsweredAt
  );
  if (heldFirstAnswer) {
    await refreshFirstAnswer(ctx, feedback._id);
  }
}

/** Deleted comments above it that nobody answers anymore. */
async function removeEmptyPlacesAbove(
  ctx: MutationCtx,
  comment: Comment
): Promise<void> {
  let above = comment.parentId;
  while (above) {
    const place: Comment | null = await ctx.db.get(above);
    if (!place?.deletedAt || (await hasReplies(ctx, place._id))) {
      return;
    }
    await ctx.db.delete(place._id);
    above = place.parentId;
  }
}

/** Removes a comment with everything others wrote under it. */
export async function removeThread(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  comment: Comment
): Promise<void> {
  const removed = await withReplies(ctx, comment);
  for (const { _id } of removed) {
    await ctx.db.delete(_id);
  }
  await removeEmptyPlacesAbove(ctx, comment);
  await forgetOnRequest(ctx, feedback, removed);
}

/** The author takes back their own words. What others answered stays. */
export async function withdrawComment(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  comment: Comment
): Promise<void> {
  if (!(await hasReplies(ctx, comment._id))) {
    await removeThread(ctx, feedback, comment);
    return;
  }
  await ctx.db.patch(comment._id, {
    ...withoutItsWords,
    deletedAt: Date.now(),
  });
  await forgetOnRequest(ctx, feedback, [comment]);
}
