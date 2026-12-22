import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { refreshFirstAnswer } from "../first_answer";

const MAX_REPLIES = 1000;

/** The comment, the replies to it, the replies to those, and so on. */
async function withReplies(
  ctx: MutationCtx,
  comment: Doc<"comments">
): Promise<Doc<"comments">[]> {
  const thread = [comment];
  for (const { _id } of thread) {
    const replies = await ctx.db
      .query("comments")
      .withIndex("by_parent", (q) => q.eq("parentId", _id))
      .take(MAX_REPLIES);
    thread.push(...replies);
  }
  return thread;
}

/** Removes a comment with its replies and keeps what the request stores true. */
export async function removeComment(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  comment: Doc<"comments">
): Promise<void> {
  const removed = await withReplies(ctx, comment);
  for (const { _id } of removed) {
    await ctx.db.delete(_id);
  }

  const counted = removed.filter((item) => !item.isInternal);
  if (counted.length === 0) {
    return;
  }
  await ctx.db.patch(feedback._id, {
    commentCount: Math.max(0, feedback.commentCount - counted.length),
  });
  const heldFirstAnswer = counted.some(
    (item) => item.createdAt === feedback.firstAnsweredAt
  );
  if (heldFirstAnswer) {
    await refreshFirstAnswer(ctx, feedback._id);
  }
}
