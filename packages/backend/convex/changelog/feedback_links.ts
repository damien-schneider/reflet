import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { changeFeedbackStatus } from "../feedback/status_change";
import { requireLinkable } from "../roadmap/linkable";
import { MAX_REQUESTS_PER_RELEASE } from "../roadmap/pending_moves";
import { requireOrgAdmin } from "../shared/access";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { feedbackStatus } from "../shared/validators";

const MAX_CANDIDATES = 200;

const linkBetween = (
  ctx: QueryCtx,
  releaseId: Id<"releases">,
  feedbackId: Id<"feedback">
): Promise<Doc<"releaseFeedback"> | null> =>
  ctx.db
    .query("releaseFeedback")
    .withIndex("by_release_feedback", (q) =>
      q.eq("releaseId", releaseId).eq("feedbackId", feedbackId)
    )
    .unique();

const addLink = async (
  ctx: MutationCtx,
  releaseId: Id<"releases">,
  feedbackId: Id<"feedback">
): Promise<Id<"releaseFeedback">> => {
  const links = await ctx.db
    .query("releaseFeedback")
    .withIndex("by_release", (q) => q.eq("releaseId", releaseId))
    .take(MAX_REQUESTS_PER_RELEASE);
  if (links.length === MAX_REQUESTS_PER_RELEASE) {
    throw new ConvexError(
      `A release can carry at most ${MAX_REQUESTS_PER_RELEASE} requests`
    );
  }
  return await ctx.db.insert("releaseFeedback", {
    createdAt: Date.now(),
    feedbackId,
    releaseId,
  });
};

/**
 * Admins. A draft keeps its requests where they are: they move when it is
 * published. `newStatus` counts only for a release that is already online.
 */
export const linkFeedback = mutation({
  args: {
    feedbackId: v.id("feedback"),
    newStatus: v.optional(feedbackStatus),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!release) {
      throw new ConvexError("Release not found");
    }
    const { user } = await requireOrgAdmin(
      ctx,
      release.organizationId,
      "link feedback to releases"
    );
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      throw new ConvexError("Request not found");
    }
    if (feedback.organizationId !== release.organizationId) {
      throw new ConvexError(
        "The request and the release must be in the same workspace"
      );
    }
    requireLinkable(feedback);

    const existing = await linkBetween(ctx, release._id, feedback._id);
    const linkId =
      existing?._id ?? (await addLink(ctx, release._id, feedback._id));
    if (release.publishedAt && args.newStatus) {
      await changeFeedbackStatus(ctx, feedback, {
        actorId: user._id,
        source: "release",
        status: args.newStatus,
      });
    }
    return linkId;
  },
  returns: v.id("releaseFeedback"),
});

export const unlinkFeedback = mutation({
  args: {
    feedbackId: v.id("feedback"),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!release) {
      throw new ConvexError("Release not found");
    }
    await requireOrgAdmin(
      ctx,
      release.organizationId,
      "unlink feedback from releases"
    );
    const link = await linkBetween(ctx, release._id, args.feedbackId);
    if (link) {
      await ctx.db.delete(link._id);
    }
    return true;
  },
  returns: v.boolean(),
});

const candidateRequests = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  search: string
): Promise<Doc<"feedback">[]> => {
  if (search) {
    return await ctx.db
      .query("feedback")
      .withSearchIndex("search_title", (q) =>
        q.search("title", search).eq("organizationId", organizationId)
      )
      .take(MAX_CANDIDATES);
  }
  return await ctx.db
    .query("feedback")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .order("desc")
    .take(MAX_CANDIDATES);
};

const isLinkedElsewhere = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  releaseId: Id<"releases"> | undefined
): Promise<boolean> => {
  const links = await ctx.db
    .query("releaseFeedback")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .take(2);
  return links.some((link) => link.releaseId !== releaseId);
};

const withTags = async (ctx: QueryCtx, feedback: Doc<"feedback">) => {
  const feedbackTags = await ctx.db
    .query("feedbackTags")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .collect();
  const tags = await Promise.all(
    feedbackTags.map(({ tagId }) => ctx.db.get(tagId))
  );
  return {
    _id: feedback._id,
    description: feedback.description,
    status: feedback.status,
    tags: tags
      .filter((tag) => tag !== null)
      .map(({ _id, name }) => ({ _id, name })),
    title: feedback.title,
    voteCount: feedback.voteCount,
  };
};

/**
 * Admins; empty for anybody else. Requests a release can be written for: the
 * 200 newest, or the best title matches for `search`. Requests another release
 * already carries are left out.
 */
export const getAvailableFeedback = query({
  args: {
    excludeReleaseId: v.optional(v.id("releases")),
    organizationId: v.id("organizations"),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const membership =
      user && (await getOrgMembership(ctx, args.organizationId, user._id));
    if (!(membership && isOrgAdmin(membership.role))) {
      return [];
    }
    const candidates = await candidateRequests(
      ctx,
      args.organizationId,
      args.search?.trim() ?? ""
    );
    const available: Doc<"feedback">[] = [];
    for (const feedback of candidates) {
      const isGone = feedback.deletedAt || feedback.isMerged;
      if (
        !(
          isGone ||
          (await isLinkedElsewhere(ctx, feedback._id, args.excludeReleaseId))
        )
      ) {
        available.push(feedback);
      }
    }
    return await Promise.all(available.map((item) => withTags(ctx, item)));
  },
  returns: v.array(
    v.object({
      _id: v.id("feedback"),
      description: v.optional(v.string()),
      status: v.string(),
      tags: v.array(v.object({ _id: v.id("tags"), name: v.string() })),
      title: v.string(),
      voteCount: v.number(),
    })
  ),
});
