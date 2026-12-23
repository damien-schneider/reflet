import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { changeFeedbackStatus } from "../feedback/status_change";
import { requireLinkable } from "../roadmap/linkable";
import { MAX_REQUESTS_PER_RELEASE } from "../roadmap/pending_moves";
import { goneError } from "../shared/gone";
import { feedbackStatus } from "../shared/validators";
import { requireReleaseAdmin } from "./releases/access";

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
      `A release holds up to ${MAX_REQUESTS_PER_RELEASE} requests. Take one out first.`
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
    const { release, user } = await requireReleaseAdmin(
      ctx,
      args.releaseId,
      "add requests to a release"
    );
    const feedback = await ctx.db.get(args.feedbackId);
    if (feedback?.organizationId !== release.organizationId) {
      throw goneError("request");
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
    const { release } = await requireReleaseAdmin(
      ctx,
      args.releaseId,
      "take requests out of a release"
    );
    const link = await linkBetween(ctx, release._id, args.feedbackId);
    if (link) {
      await ctx.db.delete(link._id);
    }
    return true;
  },
  returns: v.boolean(),
});
