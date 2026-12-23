import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireAuthUser, requireOrgMember } from "../shared/access";
import { rateLimiter } from "../shared/rate_limits";
import { requireRequest, requireVisibleRequest } from "./access/request";
import { askerValidator, resolveAsker } from "./creation/asker";
import { follow } from "./voting/follows";
import { requireOpenToVotes, toggleVote, votesBy } from "./voting/toggle_vote";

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
    const feedback = await requireVisibleRequest(ctx, args.feedbackId);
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

/**
 * A teammate heard the same wish from one more customer: the customer votes for
 * the request that is there and follows it, instead of a second request.
 */
export const addForCustomer = mutation({
  args: { feedbackId: v.id("feedback"), onBehalfOf: askerValidator },
  handler: async (ctx, args) => {
    const feedback = await requireRequest(ctx, args.feedbackId);
    const { organizationId } = feedback;
    const { user } = await requireOrgMember(ctx, organizationId);
    requireOpenToVotes(feedback);
    await rateLimiter.limit(ctx, "feedbackInteractionPerUser", {
      key: user._id,
      throws: true,
    });
    const voter = {
      externalUserId: await resolveAsker(ctx, organizationId, args.onBehalfOf),
    };
    await follow(ctx, feedback._id, voter);
    const [vote] = await votesBy(ctx, feedback._id, voter);
    if (vote?.voteType === "upvote") {
      return { added: false };
    }
    await toggleVote(ctx, feedback, { voter, voteType: "upvote" });
    return { added: true };
  },
  returns: v.object({ added: v.boolean() }),
});
