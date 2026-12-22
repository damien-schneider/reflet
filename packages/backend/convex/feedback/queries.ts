import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { statusGroup } from "../organizations/status_definitions";
import { getOrgMembership } from "../shared/membership";
import { feedbackStatus } from "../shared/validators";
import { requestDetail, toRequestDetail } from "./detail/request_detail";
import { isFeedbackPubliclyVisible } from "./public_projection";

export const getPublicMeta = query({
  args: { id: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.id);
    if (!feedback || feedback.deletedAt) {
      return null;
    }

    const org = await ctx.db.get(feedback.organizationId);
    if (!org?.isPublic) {
      return null;
    }

    if (!isFeedbackPubliclyVisible(org, feedback)) {
      return null;
    }

    return {
      description: feedback.description,
      orgName: org.name,
      orgSlug: org.slug,
      status: feedback.status,
      title: feedback.title,
      voteCount: feedback.voteCount,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      description: v.string(),
      orgName: v.string(),
      orgSlug: v.string(),
      status: feedbackStatus,
      title: v.string(),
      voteCount: v.number(),
    })
  ),
});

/**
 * Turns a feedback id taken from a URL into a real id, or null when the text
 * is not one, so a mistyped link shows not-found instead of an error page.
 */
export const resolveId = query({
  args: { id: v.string() },
  handler: (ctx, args) => ctx.db.normalizeId("feedback", args.id),
  returns: v.union(v.id("feedback"), v.null()),
});

/** Takes the raw id from the shipped page URL; a malformed one is not found. */
export const getShippedMeta = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const feedbackId = ctx.db.normalizeId("feedback", args.id);
    const feedback = feedbackId ? await ctx.db.get(feedbackId) : null;
    if (!feedback || statusGroup(feedback.status) !== "completed") {
      return null;
    }
    const org = await ctx.db.get(feedback.organizationId);
    if (!(org && isFeedbackPubliclyVisible(org, feedback))) {
      return null;
    }

    const releaseLinks = await ctx.db
      .query("releaseFeedback")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
      .collect();
    let published: Doc<"releases"> | null = null;
    for (const link of releaseLinks) {
      const release = await ctx.db.get(link.releaseId);
      if (release?.publishedAt) {
        published = release;
        break;
      }
    }

    return {
      description: feedback.description,
      orgName: org.name,
      orgSlug: org.slug,
      releaseId: published?._id ?? null,
      releaseTitle: published?.title ?? null,
      status: feedback.status,
      title: feedback.title,
      voteCount: feedback.voteCount,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      description: v.string(),
      orgName: v.string(),
      orgSlug: v.string(),
      releaseId: v.union(v.id("releases"), v.null()),
      releaseTitle: v.union(v.string(), v.null()),
      status: feedbackStatus,
      title: v.string(),
      voteCount: v.number(),
    })
  ),
});

/** Everything the page of one request shows. Null when the viewer may not see it. */
export const get = query({
  args: { id: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.id);
    if (!feedback || feedback.deletedAt) {
      return null;
    }
    const organization = await ctx.db.get(feedback.organizationId);
    if (!organization) {
      return null;
    }
    const user = await authComponent.safeGetAuthUser(ctx);
    const membership = user
      ? await getOrgMembership(ctx, organization._id, user._id)
      : null;
    if (!(membership || isFeedbackPubliclyVisible(organization, feedback))) {
      return null;
    }
    return await toRequestDetail(ctx, feedback, {
      organization,
      role: membership?.role ?? null,
      userId: user?._id,
    });
  },
  returns: v.union(requestDetail, v.null()),
});
