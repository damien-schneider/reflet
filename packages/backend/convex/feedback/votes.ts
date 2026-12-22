import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { requireAuthUser } from "../shared/access";
import { rateLimiter } from "../shared/rate_limits";
import { feedbackNotificationUrl } from "./notification_url";
import { canViewFeedback } from "./public_projection";

type VoteType = Doc<"feedbackVotes">["voteType"];

const VOTE_MILESTONES: readonly number[] = [10, 25, 50, 100, 250, 500, 1000];

const voteValue = (voteType: VoteType | null): number => {
  if (voteType === "upvote") {
    return 1;
  }
  return voteType === "downvote" ? -1 : 0;
};

async function notifyVoteMilestone(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  voteCount: number
) {
  if (!(feedback.authorId && VOTE_MILESTONES.includes(voteCount))) {
    return;
  }
  const message = `Your feedback "${feedback.title}" has reached ${voteCount} votes!`;
  const title = "Vote milestone reached!";
  await ctx.db.insert("notifications", {
    createdAt: Date.now(),
    feedbackId: feedback._id,
    isRead: false,
    message,
    title,
    type: "vote_milestone",
    userId: feedback.authorId,
  });
  await ctx.scheduler.runAfter(
    0,
    internal.notifications.push.sendPushNotification,
    {
      message,
      title,
      type: "vote_milestone",
      url: await feedbackNotificationUrl(ctx, feedback, feedback.authorId),
      userId: feedback.authorId,
    }
  );
}

/**
 * Toggle the signed-in user's vote: the same type removes it, the other type
 * switches it. `feedback.voteCount` (upvotes minus downvotes) is kept in step.
 */
export const toggle = mutation({
  args: {
    feedbackId: v.id("feedback"),
    voteType: v.union(v.literal("upvote"), v.literal("downvote")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    const feedback = await ctx.db.get(args.feedbackId);

    if (!feedback) {
      throw new Error("Feedback not found");
    }

    if (!(await canViewFeedback(ctx, feedback))) {
      throw new Error("You don't have access to vote on this feedback");
    }
    await rateLimiter.limit(ctx, "feedbackInteractionPerUser", {
      key: user._id,
      throws: true,
    });

    const existingVote = await ctx.db
      .query("feedbackVotes")
      .withIndex("by_feedback_user", (q) =>
        q.eq("feedbackId", args.feedbackId).eq("userId", user._id)
      )
      .unique();
    const previousVoteType = existingVote?.voteType ?? null;
    const nextVoteType =
      previousVoteType === args.voteType ? null : args.voteType;

    if (!existingVote) {
      await ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId: args.feedbackId,
        userId: user._id,
        voteType: args.voteType,
      });
    } else if (nextVoteType === null) {
      await ctx.db.delete(existingVote._id);
    } else {
      await ctx.db.patch(existingVote._id, { voteType: nextVoteType });
    }

    const voteCount =
      feedback.voteCount +
      voteValue(nextVoteType) -
      voteValue(previousVoteType);
    await ctx.db.patch(feedback._id, { voteCount });

    if (voteCount > feedback.voteCount) {
      await notifyVoteMilestone(ctx, feedback, voteCount);
    }

    return { voteCount, voted: nextVoteType !== null };
  },
  returns: v.object({ voteCount: v.number(), voted: v.boolean() }),
});
