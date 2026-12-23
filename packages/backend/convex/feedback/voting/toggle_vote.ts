import { ConvexError } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { voteMilestoneTitle } from "../../notifications/told_words";
import { nonUserActorName } from "../../shared/actors";
import { goneError } from "../../shared/gone";
import { settledFirstAnswer } from "../first_answer";
import { feedbackNotificationUrl } from "../notification_url";
import { mayHearAbout } from "../public_projection";
import type { Participant } from "./participant";
import type { VoteType } from "./vote_counts";
import { countsWith, storedVotes, voteCountsOf } from "./vote_counts";

const VOTE_MILESTONES: readonly number[] = [10, 25, 50, 100, 250, 500, 1000];
/** Old merges could leave one person with more than one vote on a request. */
const MAX_ROWS_PER_VOTER = 20;

export function votesBy(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  voter: Participant
): Promise<Doc<"feedbackVotes">[]> {
  const votes = ctx.db.query("feedbackVotes");
  if ("userId" in voter) {
    return votes
      .withIndex("by_feedback_user", (q) =>
        q.eq("feedbackId", feedbackId).eq("userId", voter.userId)
      )
      .take(MAX_ROWS_PER_VOTER);
  }
  return votes
    .withIndex("by_feedback_external_user", (q) =>
      q.eq("feedbackId", feedbackId).eq("externalUserId", voter.externalUserId)
    )
    .take(MAX_ROWS_PER_VOTER);
}

const milestoneAt = (voteCount: number): number =>
  VOTE_MILESTONES.findLast((milestone) => milestone <= voteCount) ?? 0;

/**
 * The highest milestone the author knows about. Votes come and go, so one the
 * request stood at before counts too, also from before this was kept.
 */
const toldMilestone = (feedback: Doc<"feedback">): number =>
  Math.max(feedback.voteMilestoneTold ?? 0, milestoneAt(feedback.voteCount));

async function notifyVoteMilestone(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  milestone: number
): Promise<void> {
  const { authorId } = feedback;
  const reachesPerson =
    authorId &&
    !authorId.startsWith("anonymous:") &&
    nonUserActorName(authorId) === undefined;
  if (!(reachesPerson && (await mayHearAbout(ctx, feedback, authorId)))) {
    return;
  }
  const message = feedback.title;
  const title = voteMilestoneTitle(milestone);
  await ctx.db.insert("notifications", {
    createdAt: Date.now(),
    feedbackId: feedback._id,
    isRead: false,
    message,
    title,
    type: "vote_milestone",
    userId: authorId,
  });
  await ctx.scheduler.runAfter(
    0,
    internal.notifications.push.sendPushNotification,
    {
      message,
      title,
      type: "vote_milestone",
      url: await feedbackNotificationUrl(ctx, feedback, authorId),
      userId: authorId,
    }
  );
}

/** A merged request passed its votes on: one added to it now counts nowhere. */
export const requireOpenToVotes = (feedback: Doc<"feedback">): void => {
  if (feedback.deletedAt) {
    throw goneError("request");
  }
  if (feedback.isMerged) {
    throw new ConvexError(
      "This request was merged into another one. Vote on that one instead."
    );
  }
};

/**
 * The one way a vote changes: the same type again takes it back, the other type
 * switches it. Keeps the counters of the request in step and leaves at most one
 * vote per person.
 */
export async function toggleVote(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  ballot: { voter: Participant; voteType: VoteType }
): Promise<{ voteCount: number; voted: boolean }> {
  requireOpenToVotes(feedback);
  const firstAnswer = await settledFirstAnswer(ctx, feedback);
  let counts = await voteCountsOf(ctx, feedback);

  const [current, ...repeated] = await votesBy(ctx, feedback._id, ballot.voter);
  for (const vote of repeated) {
    await ctx.db.delete(vote._id);
    counts = countsWith(counts, { by: -1, voteType: vote.voteType });
  }

  const takesItBack = current?.voteType === ballot.voteType;
  if (current) {
    counts = countsWith(counts, { by: -1, voteType: current.voteType });
  }
  if (!takesItBack) {
    counts = countsWith(counts, { by: 1, voteType: ballot.voteType });
  }

  if (current && takesItBack) {
    await ctx.db.delete(current._id);
  } else if (current) {
    await ctx.db.patch(current._id, { voteType: ballot.voteType });
  } else {
    await ctx.db.insert("feedbackVotes", {
      createdAt: Date.now(),
      feedbackId: feedback._id,
      voteType: ballot.voteType,
      ...ballot.voter,
    });
  }

  const stored = storedVotes(counts);
  const told = toldMilestone(feedback);
  const reached = milestoneAt(stored.voteCount);
  await ctx.db.patch(feedback._id, {
    ...stored,
    ...firstAnswer,
    voteMilestoneTold: Math.max(told, reached) || undefined,
  });
  if (reached > told) {
    await notifyVoteMilestone(ctx, feedback, reached);
  }
  return { voteCount: stored.voteCount, voted: !takesItBack };
}
