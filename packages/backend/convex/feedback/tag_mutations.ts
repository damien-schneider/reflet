import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireRequestAdmin } from "./access/request";
import { confirmTag, refuseTag } from "./tag_decisions";

export const addToFeedback = mutation({
  args: {
    feedbackId: v.id("feedback"),
    tagId: v.id("tags"),
  },
  handler: async (ctx, args) => {
    const { feedback } = await requireRequestAdmin(
      ctx,
      args.feedbackId,
      "tag requests"
    );
    return confirmTag(ctx, feedback, args.tagId);
  },
  returns: v.id("feedbackTags"),
});

export const removeFromFeedback = mutation({
  args: {
    feedbackId: v.id("feedback"),
    tagId: v.id("tags"),
  },
  handler: async (ctx, args) => {
    const { feedback } = await requireRequestAdmin(
      ctx,
      args.feedbackId,
      "remove tags from requests"
    );
    await refuseTag(ctx, feedback, args.tagId);
    return true;
  },
  returns: v.boolean(),
});
