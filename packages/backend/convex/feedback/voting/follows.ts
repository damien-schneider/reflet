import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import type { Participant } from "./participant";

/** Old merges could leave one person following a request more than once. */
const MAX_ROWS_PER_FOLLOWER = 20;

function followsBy(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  person: Participant
): Promise<Doc<"feedbackSubscriptions">[]> {
  const follows = ctx.db.query("feedbackSubscriptions");
  if ("userId" in person) {
    return follows
      .withIndex("by_feedback_user", (q) =>
        q.eq("feedbackId", feedbackId).eq("userId", person.userId)
      )
      .take(MAX_ROWS_PER_FOLLOWER);
  }
  return follows
    .withIndex("by_feedback_external_user", (q) =>
      q.eq("feedbackId", feedbackId).eq("externalUserId", person.externalUserId)
    )
    .take(MAX_ROWS_PER_FOLLOWER);
}

export const isFollowing = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  person: Participant
): Promise<boolean> => (await followsBy(ctx, feedbackId, person)).length > 0;

/** Returns false when the person already followed the request. */
export async function follow(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">,
  person: Participant
): Promise<boolean> {
  if (await isFollowing(ctx, feedbackId, person)) {
    return false;
  }
  await ctx.db.insert("feedbackSubscriptions", {
    createdAt: Date.now(),
    feedbackId,
    ...person,
  });
  return true;
}

/** Returns false when there was nothing to stop following. */
export async function unfollow(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">,
  person: Participant
): Promise<boolean> {
  const follows = await followsBy(ctx, feedbackId, person);
  for (const row of follows) {
    await ctx.db.delete(row._id);
  }
  return follows.length > 0;
}
