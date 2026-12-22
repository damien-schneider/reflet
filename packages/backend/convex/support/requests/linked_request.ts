import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { isFeedbackPubliclyVisible } from "../../feedback/public_projection";
import { feedbackStatus } from "../../shared/validators";
import type { ConversationAccess } from "../access";

const MAX_MERGE_HOPS = 5;

/** The request a conversation led to, as the viewer may see it. */
export const linkedRequest = v.object({
  hasVoted: v.boolean(),
  id: v.id("feedback"),
  /** False means only the team sees this card, never the customer. */
  isPublic: v.boolean(),
  stage: v.union(v.object({ color: v.string(), name: v.string() }), v.null()),
  status: feedbackStatus,
  title: v.string(),
  voteCount: v.number(),
});

export type LinkedRequest = Infer<typeof linkedRequest>;

/** Follows merges, so a conversation keeps pointing at the surviving request. */
export const findLiveFeedback = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  organizationId: Id<"organizations">
): Promise<Doc<"feedback"> | null> => {
  let feedback = await ctx.db.get(feedbackId);
  for (let hop = 0; hop < MAX_MERGE_HOPS && feedback?.mergedIntoId; hop++) {
    feedback = await ctx.db.get(feedback.mergedIntoId);
  }
  if (
    !feedback ||
    feedback.deletedAt !== undefined ||
    feedback.isMerged ||
    feedback.organizationId !== organizationId
  ) {
    return null;
  }
  return feedback;
};

const hasVoted = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  userId: string
): Promise<boolean> =>
  (await ctx.db
    .query("feedbackVotes")
    .withIndex("by_feedback_user", (q) =>
      q.eq("feedbackId", feedbackId).eq("userId", userId)
    )
    .first()) !== null;

export const loadLinkedRequest = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">,
  access: ConversationAccess
): Promise<LinkedRequest | undefined> => {
  if (!conversation.linkedFeedbackId) {
    return undefined;
  }
  const feedback = await findLiveFeedback(
    ctx,
    conversation.linkedFeedbackId,
    conversation.organizationId
  );
  if (!feedback) {
    return undefined;
  }
  const organization = await ctx.db.get(conversation.organizationId);
  const isPublic = isFeedbackPubliclyVisible(organization, feedback);
  if (!(isPublic || access.isAdmin)) {
    return undefined;
  }
  const stage =
    feedback.organizationStatusId &&
    (await ctx.db.get(feedback.organizationStatusId));

  return {
    hasVoted: await hasVoted(ctx, feedback._id, access.viewerId),
    id: feedback._id,
    isPublic,
    stage: stage ? { color: stage.color, name: stage.name } : null,
    status: feedback.status,
    title: feedback.title,
    voteCount: feedback.voteCount,
  };
};
