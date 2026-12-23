import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { requireLinkable } from "../roadmap/linkable";
import type { OrgAccess } from "../shared/access";
import { requireOrgAdmin } from "../shared/access";
import { goneError } from "../shared/gone";
import {
  linksOfMilestone,
  MAX_REQUESTS_PER_MILESTONE,
} from "./milestone_requests";

const requireMilestoneAdmin = async (
  ctx: MutationCtx,
  milestoneId: Id<"milestones">,
  action: string
): Promise<OrgAccess & { milestone: Doc<"milestones"> }> => {
  const milestone = await ctx.db.get(milestoneId);
  if (!milestone) {
    throw goneError("milestone");
  }
  const access = await requireOrgAdmin(ctx, milestone.organizationId, action);
  return { ...access, milestone };
};

const findLink = (
  ctx: MutationCtx,
  link: { feedbackId: Id<"feedback">; milestoneId: Id<"milestones"> }
): Promise<Doc<"milestoneFeedback"> | null> =>
  ctx.db
    .query("milestoneFeedback")
    .withIndex("by_milestone_feedback", (q) =>
      q.eq("milestoneId", link.milestoneId).eq("feedbackId", link.feedbackId)
    )
    .unique();

export const remove = mutation({
  args: { id: v.id("milestones") },
  handler: async (ctx, args) => {
    await requireMilestoneAdmin(ctx, args.id, "delete milestones");
    for (const link of await linksOfMilestone(ctx, args.id)) {
      await ctx.db.delete(link._id);
    }
    await ctx.db.delete(args.id);
    return true;
  },
  returns: v.boolean(),
});

export const addFeedback = mutation({
  args: {
    feedbackId: v.id("feedback"),
    milestoneId: v.id("milestones"),
  },
  handler: async (ctx, args) => {
    const { milestone, user } = await requireMilestoneAdmin(
      ctx,
      args.milestoneId,
      "add requests to a milestone"
    );
    const feedback = await ctx.db.get(args.feedbackId);
    if (feedback?.organizationId !== milestone.organizationId) {
      throw goneError("request");
    }
    requireLinkable(feedback);
    const existing = await findLink(ctx, args);
    if (existing) {
      return existing._id;
    }
    const links = await linksOfMilestone(ctx, args.milestoneId);
    if (links.length >= MAX_REQUESTS_PER_MILESTONE) {
      throw new ConvexError(
        `A milestone holds up to ${MAX_REQUESTS_PER_MILESTONE} requests. Take one out first.`
      );
    }
    return await ctx.db.insert("milestoneFeedback", {
      ...args,
      addedAt: Date.now(),
      addedBy: user._id,
    });
  },
  returns: v.id("milestoneFeedback"),
});

export const removeFeedback = mutation({
  args: {
    feedbackId: v.id("feedback"),
    milestoneId: v.id("milestones"),
  },
  handler: async (ctx, args) => {
    await requireMilestoneAdmin(
      ctx,
      args.milestoneId,
      "unlink feedback from milestones"
    );
    const link = await findLink(ctx, args);
    if (link) {
      await ctx.db.delete(link._id);
    }
    return true;
  },
  returns: v.boolean(),
});
