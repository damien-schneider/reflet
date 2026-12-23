import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { requireOrgMember } from "../shared/access";
import { latestTriage, triageValidator } from "./detail/history";
import { similarTo } from "./detail/links";
import { teamIdsOf } from "./first_answer";
import { originOf, requestOrigin } from "./people/origin";
import { createPersonResolver, personValidator } from "./people/person";
import { publicationState } from "./property_values";
import { excerptOf } from "./rows/excerpt";
import { similarRequest } from "./rows/links";
import { feedbackTables } from "./tableFields";

/** Rejected and internal requests share the index, so read past them. */
const MAX_SCANNED = 1000;
const MAX_ITEMS = 200;

const {
  aiJunk,
  aiNeedsReview,
  aiUsefulness,
  attachments,
  needsClarification,
  source,
} = feedbackTables.feedback.validator.fields;

const pendingRequest = v.object({
  _id: v.id("feedback"),
  aiJunk,
  aiNeedsReview,
  aiUsefulness,
  askedFrom: requestOrigin,
  attachments,
  author: personValidator,
  /** The replies that go public with it. Notes stay with the team. */
  commentCount: v.number(),
  createdAt: v.number(),
  description: v.string(),
  excerpt: v.string(),
  needsClarification,
  similarTo: v.union(similarRequest, v.null()),
  source,
  title: v.string(),
  triage: v.union(triageValidator, v.null()),
});

/** What waits for a decision on publication, newest first. For members only. */
export const collectPendingReview = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Infer<typeof pendingRequest>[]> => {
  const unapproved = await ctx.db
    .query("feedback")
    .withIndex("by_org_approved", (q) =>
      q.eq("organizationId", organizationId).eq("isApproved", false)
    )
    .order("desc")
    .take(MAX_SCANNED);
  const pending = unapproved
    .filter(
      (feedback) =>
        !(feedback.deletedAt || feedback.isMerged) &&
        publicationState(feedback) === "pending"
    )
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_ITEMS);

  const teamIds = await teamIdsOf(ctx, organizationId);
  const people = createPersonResolver(ctx, { isMember: true, teamIds });
  return await Promise.all(
    pending.map(async (feedback) => ({
      _id: feedback._id,
      aiJunk: feedback.aiJunk,
      aiNeedsReview: feedback.aiNeedsReview,
      aiUsefulness: feedback.aiUsefulness,
      askedFrom: originOf(feedback, teamIds),
      attachments: feedback.attachments,
      author: await people.authorOf(feedback),
      commentCount: feedback.commentCount,
      createdAt: feedback.createdAt,
      description: feedback.description,
      excerpt: excerptOf(feedback.description),
      needsClarification: feedback.needsClarification,
      similarTo: await similarTo(ctx, feedback),
      source: feedback.source,
      title: feedback.title,
      triage: await latestTriage(ctx, feedback._id),
    }))
  );
};

export const listPendingReview = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const access = await requireOrgMember(ctx, args.organizationId);

    return {
      canApprove: access.isAdmin,
      items: await collectPendingReview(ctx, args.organizationId),
    };
  },
  returns: v.object({
    canApprove: v.boolean(),
    items: v.array(pendingRequest),
  }),
});
