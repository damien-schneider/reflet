import { ConvexError, v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { postComment } from "../feedback/thread/post_comment";
import { apiError } from "../shared/api_errors";
import { MAX_COMMENT_LENGTH } from "../shared/constants";
import { validateInputLength } from "../shared/validators";
import { requireOwned, requireOwnedComment } from "./owned_record";

const MAX_AGENT_NAME_LENGTH = 200;

/**
 * A comment written with the organization's secret key (the CLI, an agent).
 * The key speaks for the team, so the comment is official and has no user
 * author.
 */
export const createComment = internalMutation({
  args: {
    /** Who wrote it. Left out, the agent that holds the request is credited. */
    agentName: v.optional(v.string()),
    body: v.string(),
    feedbackId: v.id("feedback"),
    organizationId: v.id("organizations"),
    parentId: v.optional(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const body = args.body.trim();
    if (!body) {
      throw new ConvexError("Comment body can’t be empty");
    }
    validateInputLength(body, MAX_COMMENT_LENGTH, "Comment body");
    validateInputLength(args.agentName, MAX_AGENT_NAME_LENGTH, "Agent name");

    const feedback = await requireOwned(ctx, "feedback", {
      id: args.feedbackId,
      organizationId: args.organizationId,
    });
    if (feedback.deletedAt) {
      throw apiError("not_found", "Feedback not found");
    }
    if (args.parentId) {
      await requireOwnedComment(ctx, {
        commentId: args.parentId,
        organizationId: args.organizationId,
      });
    }
    const id = await postComment(ctx, feedback, {
      draft: {
        agentName: args.agentName?.trim() || feedback.claimedBy,
        body,
        isOfficial: true,
        parentId: args.parentId,
      },
      isMember: false,
    });
    return { id };
  },
  returns: v.object({ id: v.id("comments") }),
});
