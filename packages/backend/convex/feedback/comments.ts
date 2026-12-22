import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireAuthUser } from "../shared/access";
import { MAX_COMMENT_LENGTH } from "../shared/constants";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { rateLimiter } from "../shared/rate_limits";
import { validateInputLength } from "../shared/validators";
import { requireOurFiles } from "../uploads/public_files";
import { teamIdsOf } from "./first_answer";
import { createPersonResolver } from "./people/person";
import {
  canViewFeedback,
  isFeedbackPubliclyVisible,
} from "./public_projection";
import { validateAttachments } from "./submission_limits";
import { listedComment, listThread } from "./thread/list_thread";
import { postComment } from "./thread/post_comment";
import { removeThread, withdrawComment } from "./thread/remove_comment";

/**
 * The conversation of a request. Notes are only there for members, with
 * `isInternal: true`. A very long conversation gives its latest comments.
 */
export const list = query({
  args: {
    feedbackId: v.id("feedback"),
    sortBy: v.optional(v.union(v.literal("newest"), v.literal("oldest"))),
  },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    const organization = feedback
      ? await ctx.db.get(feedback.organizationId)
      : null;
    if (!(feedback && organization)) {
      return [];
    }

    const user = await authComponent.safeGetAuthUser(ctx);
    const membership = user
      ? await getOrgMembership(ctx, organization._id, user._id)
      : null;
    const isMember = membership !== null;
    if (!(isMember || isFeedbackPubliclyVisible(organization, feedback))) {
      return [];
    }

    const teamIds = await teamIdsOf(ctx, organization._id);
    const thread = await listThread(ctx, feedback._id, {
      isAdmin: isOrgAdmin(membership?.role),
      isMember,
      organization,
      people: createPersonResolver(ctx, { isMember, teamIds }),
      userId: user?._id,
    });
    return args.sortBy === "newest" ? thread.reverse() : thread;
  },
  returns: v.array(listedComment),
});

const validateComment = (input: {
  attachments?: string[];
  body: string;
}): void => {
  validateInputLength(input.body, MAX_COMMENT_LENGTH, "Comment");
  validateAttachments(input.attachments);
  if (!(input.body.trim() || input.attachments?.length)) {
    throw new ConvexError("Write something or attach a file.");
  }
};

/**
 * Comment on a request. Members can pass `isInternal: true` to leave a note
 * only the team sees; a reply to a note is always a note.
 */
export const create = mutation({
  args: {
    attachments: v.optional(v.array(v.string())),
    body: v.string(),
    feedbackId: v.id("feedback"),
    isInternal: v.optional(v.boolean()),
    parentId: v.optional(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    validateComment(args);

    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback || feedback.deletedAt) {
      throw new Error("Feedback not found");
    }
    if (!(await canViewFeedback(ctx, feedback))) {
      throw new Error("You don’t have access to comment on this feedback");
    }
    const membership = await getOrgMembership(
      ctx,
      feedback.organizationId,
      user._id
    );
    if (args.isInternal && !membership) {
      throw new Error("Only members can leave a team note");
    }
    if (!membership) {
      await requireOurFiles(ctx, args.attachments);
    }
    await rateLimiter.limit(ctx, "feedbackInteractionPerUser", {
      key: user._id,
      throws: true,
    });

    return await postComment(ctx, feedback, {
      draft: {
        attachments: args.attachments,
        authorId: user._id,
        body: args.body,
        isInternal: args.isInternal,
        isOfficial: false,
        parentId: args.parentId,
      },
      isMember: membership !== null,
    });
  },
  returns: v.id("comments"),
});

/** The comment with what the signed-in user is to its workspace. */
async function requireComment(ctx: MutationCtx, commentId: Id<"comments">) {
  const user = await requireAuthUser(ctx);
  const comment = await ctx.db.get(commentId);
  if (!comment) {
    throw new Error("Comment not found");
  }
  const feedback = await ctx.db.get(comment.feedbackId);
  if (!feedback) {
    throw new Error("Feedback not found");
  }
  const membership = await getOrgMembership(
    ctx,
    feedback.organizationId,
    user._id
  );
  if (comment.isInternal && !membership) {
    throw new Error("Comment not found");
  }
  return {
    comment,
    feedback,
    isAdmin: isOrgAdmin(membership?.role),
    isAuthor: comment.authorId === user._id,
    isMember: membership !== null,
  };
}

/** Edit your own comment. Leaving `attachments` out keeps the files. */
export const update = mutation({
  args: {
    attachments: v.optional(v.array(v.string())),
    body: v.string(),
    id: v.id("comments"),
  },
  handler: async (ctx, args) => {
    const { comment, isAdmin, isAuthor, isMember } = await requireComment(
      ctx,
      args.id
    );
    if (!isAuthor) {
      throw new Error("You can only edit your own comments");
    }
    const attachments = args.attachments ?? comment.attachments;
    validateComment({ attachments, body: args.body });
    if (!isMember) {
      await requireOurFiles(ctx, attachments, comment.attachments);
    }

    const edit: Partial<Doc<"comments">> = {
      attachments,
      body: args.body,
      isOfficial: comment.isOfficial && isAdmin,
      updatedAt: Date.now(),
    };
    await ctx.db.patch(args.id, edit);
    return args.id;
  },
  returns: v.id("comments"),
});

/**
 * Delete a comment. An admin deletes any, with the replies to it. Everybody
 * else deletes their own; replies to it stay, under an empty place.
 */
export const remove = mutation({
  args: { id: v.id("comments") },
  handler: async (ctx, args) => {
    const { comment, feedback, isAdmin, isAuthor } = await requireComment(
      ctx,
      args.id
    );
    if (!(isAdmin || isAuthor)) {
      throw new Error("You don’t have permission to delete this comment");
    }
    await (isAdmin ? removeThread : withdrawComment)(ctx, feedback, comment);
    return true;
  },
  returns: v.boolean(),
});
