import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireAuthUser } from "../shared/access";
import { MAX_COMMENT_LENGTH } from "../shared/constants";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { rateLimiter } from "../shared/rate_limits";
import { validateInputLength } from "../shared/validators";
import { feedbackNotificationUrl } from "./notification_url";
import {
  canViewFeedback,
  isFeedbackPubliclyVisible,
} from "./public_projection";

const listedComment = v.object({
  _creationTime: v.number(),
  _id: v.id("comments"),
  author: v.optional(
    v.object({
      email: v.optional(v.string()),
      image: v.optional(v.string()),
      name: v.optional(v.string()),
    })
  ),
  body: v.string(),
  createdAt: v.number(),
  feedbackId: v.id("feedback"),
  isOfficial: v.boolean(),
  parentId: v.optional(v.id("comments")),
  updatedAt: v.number(),
});

/**
 * The visible author of a comment: a Reflet user, or the widget/SDK user who
 * wrote it. Emails are only shown to members of the organization.
 */
async function resolveCommentAuthor(
  ctx: QueryCtx,
  comment: Doc<"comments">,
  isMember: boolean
) {
  if (comment.authorId) {
    const user = await authComponent.getAnyUserById(ctx, comment.authorId);
    return user
      ? {
          email: isMember ? user.email : undefined,
          image: user.image || undefined,
          name: user.name || undefined,
        }
      : undefined;
  }
  const externalUser = comment.externalUserId
    ? await ctx.db.get(comment.externalUserId)
    : null;
  return externalUser
    ? {
        email: isMember ? externalUser.email : undefined,
        image: externalUser.avatar,
        name: externalUser.name,
      }
    : undefined;
}

/**
 * List comments for a feedback item
 */
export const list = query({
  args: {
    feedbackId: v.id("feedback"),
    sortBy: v.optional(v.union(v.literal("newest"), v.literal("oldest"))),
  },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      return [];
    }

    const org = await ctx.db.get(feedback.organizationId);
    if (!org) {
      return [];
    }

    const user = await authComponent.safeGetAuthUser(ctx);

    // Check access
    let isMember = false;
    if (user) {
      const membership = await ctx.db
        .query("organizationMembers")
        .withIndex("by_org_user", (q) =>
          q.eq("organizationId", feedback.organizationId).eq("userId", user._id)
        )
        .unique();
      isMember = !!membership;
    }

    if (!(isMember || isFeedbackPubliclyVisible(org, feedback))) {
      return [];
    }

    // Get all comments for this feedback
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", args.feedbackId))
      .collect();

    // Sort
    const sortBy = args.sortBy || "oldest";
    if (sortBy === "newest") {
      comments.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      comments.sort((a, b) => a.createdAt - b.createdAt);
    }

    // Only fields the comment views render: who wrote a comment is shown
    // through `author`, never through raw user or widget-user ids.
    return await Promise.all(
      comments.map(async (comment) => ({
        _creationTime: comment._creationTime,
        _id: comment._id,
        author: await resolveCommentAuthor(ctx, comment, isMember),
        body: comment.body,
        createdAt: comment.createdAt,
        feedbackId: comment.feedbackId,
        isOfficial: comment.isOfficial,
        parentId: comment.parentId,
        updatedAt: comment.updatedAt,
      }))
    );
  },
  returns: v.array(listedComment),
});

// ============================================
// MUTATIONS
// ============================================

/**
 * Create a new comment
 */
export const create = mutation({
  args: {
    body: v.string(),
    feedbackId: v.id("feedback"),
    parentId: v.optional(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    // Validate input length
    validateInputLength(args.body, MAX_COMMENT_LENGTH, "Comment");

    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      throw new Error("Feedback not found");
    }

    if (!(await canViewFeedback(ctx, feedback))) {
      throw new Error("You don't have access to comment on this feedback");
    }
    await rateLimiter.limit(ctx, "feedbackInteractionPerUser", {
      key: user._id,
      throws: true,
    });

    // Validate parent comment if provided
    if (args.parentId) {
      const parentComment = await ctx.db.get(args.parentId);
      if (!parentComment || parentComment.feedbackId !== args.feedbackId) {
        throw new Error("Invalid parent comment");
      }
    }

    const now = Date.now();
    const commentId = await ctx.db.insert("comments", {
      authorId: user._id,
      body: args.body,
      createdAt: now,
      feedbackId: args.feedbackId,
      isOfficial: false,
      parentId: args.parentId,
      updatedAt: now,
    });

    // Update comment count
    await ctx.db.patch(args.feedbackId, {
      commentCount: feedback.commentCount + 1,
    });

    // Create notification for feedback author (if not commenting on own feedback)
    if (feedback.authorId && feedback.authorId !== user._id) {
      await ctx.db.insert("notifications", {
        createdAt: now,
        feedbackId: args.feedbackId,
        isRead: false,
        message: `Someone commented on "${feedback.title}"`,
        title: "New comment on your feedback",
        type: "new_comment",
        userId: feedback.authorId,
      });

      // Trigger push notification
      await ctx.scheduler.runAfter(
        0,
        internal.notifications.push.sendPushNotification,
        {
          message: `Someone commented on "${feedback.title}"`,
          title: "New comment on your feedback",
          type: "new_comment",
          url: await feedbackNotificationUrl(ctx, feedback, feedback.authorId),
          userId: feedback.authorId,
        }
      );
    }

    return commentId;
  },
});

/**
 * Update a comment
 */
export const update = mutation({
  args: {
    body: v.string(),
    id: v.id("comments"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    // Validate input length
    validateInputLength(args.body, MAX_COMMENT_LENGTH, "Comment");

    const comment = await ctx.db.get(args.id);
    if (!comment) {
      throw new Error("Comment not found");
    }

    if (comment.authorId !== user._id) {
      throw new Error("You can only edit your own comments");
    }

    const feedback = await ctx.db.get(comment.feedbackId);
    const membership = feedback
      ? await getOrgMembership(ctx, feedback.organizationId, user._id)
      : null;
    const keepsOfficialMark =
      comment.isOfficial && isOrgAdmin(membership?.role);
    await ctx.db.patch(args.id, {
      body: args.body,
      isOfficial: keepsOfficialMark ? comment.isOfficial : undefined,
      updatedAt: Date.now(),
    });

    return args.id;
  },
});

/**
 * Delete a comment
 */
export const remove = mutation({
  args: { id: v.id("comments") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const comment = await ctx.db.get(args.id);
    if (!comment) {
      throw new Error("Comment not found");
    }

    const feedback = await ctx.db.get(comment.feedbackId);
    if (!feedback) {
      throw new Error("Feedback not found");
    }

    // Check permissions
    const membership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", feedback.organizationId).eq("userId", user._id)
      )
      .unique();

    const isAdmin =
      membership?.role === "admin" || membership?.role === "owner";
    const isAuthor = comment.authorId === user._id;

    if (!(isAdmin || isAuthor)) {
      throw new Error("You don't have permission to delete this comment");
    }

    // Delete replies first
    const replies = await ctx.db
      .query("comments")
      .withIndex("by_parent", (q) => q.eq("parentId", args.id))
      .collect();

    let deletedCount = 1; // The comment itself
    for (const reply of replies) {
      await ctx.db.delete(reply._id);
      deletedCount++;
    }

    // Delete the comment
    await ctx.db.delete(args.id);

    // Update comment count
    await ctx.db.patch(comment.feedbackId, {
      commentCount: Math.max(0, feedback.commentCount - deletedCount),
    });

    return true;
  },
});
