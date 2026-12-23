import { ConvexError } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { goneError } from "../../shared/gone";
import { rateLimiter } from "../../shared/rate_limits";
import { requireOurFiles } from "../../uploads/public_files";
import { firstAnsweredAtOf, teamIdsOf } from "../first_answer";
import { isFeedbackPublishable } from "../property_values";
import { announcedAtOf } from "./announce";

type AuthorText = Partial<
  Pick<Doc<"feedback">, "attachments" | "description" | "title">
>;

const hasOtherVoter = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<boolean> => {
  const votes = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .take(2);
  return votes.some((vote) => vote.userId !== feedback.authorId);
};

/** Team notes count too: somebody is on it. */
const hasOtherCommenter = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<boolean> => {
  const comments = ctx.db
    .query("comments")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id));
  for await (const comment of comments) {
    if (
      comment.authorId !== feedback.authorId &&
      comment.deletedAt === undefined
    ) {
      return true;
    }
  }
  return false;
};

const isPlanned = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<boolean> => {
  const { claimedAt, status } = feedback;
  if (claimedAt || !(status === "open" || status === "under_review")) {
    return true;
  }
  const milestone = await ctx.db
    .query("milestoneFeedback")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .first();
  return milestone !== null;
};

const isAnswered = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<boolean> => {
  const teamIds = await teamIdsOf(ctx, feedback.organizationId);
  return (await firstAnsweredAtOf(ctx, feedback, teamIds)) !== undefined;
};

const isGoneForAuthor = (feedback: Doc<"feedback">): boolean =>
  feedback.deletedAt !== undefined || feedback.isInternal === true;

/**
 * Whether an outsider may still change or remove the request they posted. Once
 * others voted, commented, answered or planned it, it is not only theirs.
 */
export const isStillTheirs = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<boolean> =>
  !(
    isGoneForAuthor(feedback) ||
    feedback.isMerged ||
    (await isPlanned(ctx, feedback)) ||
    (await hasOtherVoter(ctx, feedback)) ||
    (await hasOtherCommenter(ctx, feedback)) ||
    (await isAnswered(ctx, feedback))
  );

export const requireStillTheirs = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  change: "changed" | "removed"
): Promise<void> => {
  if (isGoneForAuthor(feedback)) {
    throw goneError("request");
  }
  if (!(await isStillTheirs(ctx, feedback))) {
    throw new ConvexError(
      `Other people have voted on this request or answered it, so it can’t be ${change} anymore. Add a comment instead.`
    );
  }
};

/**
 * New words from an outsider are a new request: nobody outside sees them before
 * triage, or a person, let them through. What a teammate holds back stays so.
 */
export async function rewordAsOutsider(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  text: AuthorText
): Promise<void> {
  await requireStillTheirs(ctx, feedback, "changed");
  await requireOurFiles(ctx, text.attachments, feedback.attachments);
  await rateLimiter.limit(ctx, "feedbackPerUser", {
    key: feedback.authorId,
    throws: true,
  });
  await ctx.db.patch(feedback._id, {
    ...text,
    ...(isFeedbackPublishable(feedback)
      ? {
          announcedAt: announcedAtOf(feedback),
          isApproved: false,
          publicationReviewedAt: undefined,
          publicationReviewedBy: undefined,
        }
      : {}),
    updatedAt: Date.now(),
  });
  await ctx.scheduler.runAfter(
    0,
    internal.feedback.auto_tagging_actions.processAutoTagging,
    { feedbackId: feedback._id }
  );
}
