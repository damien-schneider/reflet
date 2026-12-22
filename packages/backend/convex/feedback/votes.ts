import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireAuthUser } from "../shared/access";
import { rateLimiter } from "../shared/rate_limits";
import { canViewFeedback } from "./public_projection";
import { toggleVote } from "./voting/toggle_vote";

/**
 * Toggle the signed-in user's vote: the same type removes it, the other type
 * switches it.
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
    return await toggleVote(ctx, feedback, {
      voter: { userId: user._id },
      voteType: args.voteType,
    });
  },
  returns: v.object({ voteCount: v.number(), voted: v.boolean() }),
});
