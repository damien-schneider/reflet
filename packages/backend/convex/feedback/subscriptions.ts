import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireAuthUser } from "../shared/access";
import { requireVisibleRequest } from "./access/request";
import { follow, isFollowing, unfollow } from "./voting/follows";

/** Whether the signed-in user follows a request. */
export const isSubscribed = query({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    return user
      ? await isFollowing(ctx, args.feedbackId, { userId: user._id })
      : false;
  },
  returns: v.boolean(),
});

/**
 * Follow a request, or stop following it. A page says which of the two it means:
 * it may show an old state. Without a word the state is turned around.
 */
export const toggle = mutation({
  args: {
    feedbackId: v.id("feedback"),
    shouldFollow: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    const person = { userId: user._id };
    const shouldFollow =
      args.shouldFollow ?? !(await isFollowing(ctx, args.feedbackId, person));
    if (!shouldFollow) {
      await unfollow(ctx, args.feedbackId, person);
      return { subscribed: false };
    }
    await requireVisibleRequest(ctx, args.feedbackId);
    await follow(ctx, args.feedbackId, person);
    return { subscribed: true };
  },
  returns: v.object({ subscribed: v.boolean() }),
});
