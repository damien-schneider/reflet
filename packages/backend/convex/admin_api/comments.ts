import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { MAX_COMMENT_LENGTH } from "../shared/constants";
import { validateInputLength } from "../shared/validators";

/**
 * A comment written with the organization's secret key (the CLI, an agent).
 * The key speaks for the team, so the comment is official and has no user
 * author.
 */
export const createComment = internalMutation({
  args: {
    body: v.string(),
    feedbackId: v.id("feedback"),
    organizationId: v.id("organizations"),
    parentId: v.optional(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const body = args.body.trim();
    if (!body) {
      throw new Error("Comment body can't be empty");
    }
    validateInputLength(body, MAX_COMMENT_LENGTH, "Comment body");

    const feedback = await ctx.db.get(args.feedbackId);
    if (
      !feedback ||
      feedback.organizationId !== args.organizationId ||
      feedback.deletedAt
    ) {
      throw new Error("Feedback not found");
    }
    if (args.parentId) {
      const parent = await ctx.db.get(args.parentId);
      if (!parent || parent.feedbackId !== feedback._id) {
        throw new Error("Parent comment not found");
      }
    }

    const now = Date.now();
    const id = await ctx.db.insert("comments", {
      body,
      createdAt: now,
      feedbackId: feedback._id,
      isOfficial: true,
      parentId: args.parentId,
      updatedAt: now,
    });
    await ctx.db.patch(feedback._id, {
      commentCount: feedback.commentCount + 1,
      updatedAt: now,
    });
    return { id };
  },
  returns: v.object({ id: v.id("comments") }),
});
