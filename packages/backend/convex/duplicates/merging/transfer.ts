import { ConvexError } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { participantKey } from "../../feedback/voting/participant";
import type { VoteCounts } from "../../feedback/voting/vote_counts";
import { countsWith, voteCountsOf } from "../../feedback/voting/vote_counts";

/** What one transaction can read and write with room to spare. */
const MAX_ROWS_LEAVING = 4000;
const MAX_ROWS_STAYING = 10_000;

export interface MergePair {
  source: Doc<"feedback">;
  target: Doc<"feedback">;
}

export interface TransferPlan {
  follows: Doc<"feedbackSubscriptions">[];
  /** People who voted on both. They keep the vote on the one that stays. */
  overlap: number;
  result: VoteCounts;
  votes: Doc<"feedbackVotes">[];
}

const withinLimit = <Row>(rows: Row[], max: number): Row[] => {
  if (rows.length > max) {
    throw new ConvexError(
      "Too many people are on these requests to merge them"
    );
  }
  return rows;
};

export const votesOn = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  max = MAX_ROWS_STAYING
): Promise<Doc<"feedbackVotes">[]> =>
  withinLimit(
    await ctx.db
      .query("feedbackVotes")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
      .take(max + 1),
    max
  );

export const followsOf = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  max = MAX_ROWS_STAYING
): Promise<Doc<"feedbackSubscriptions">[]> =>
  withinLimit(
    await ctx.db
      .query("feedbackSubscriptions")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
      .take(max + 1),
    max
  );

type PersonRow = Parameters<typeof participantKey>[0];

/** The rows of people who are not on the other request yet, one per person. */
function newcomers<Row extends PersonRow>(
  leaving: Row[],
  stayingRows: PersonRow[]
): { moving: Row[]; overlap: number } {
  const present = new Set(stayingRows.map(participantKey));
  const moving = new Map<string, Row>();
  const overlapping = new Set<string>();
  for (const row of leaving) {
    const person = participantKey(row);
    if (!person) {
      continue;
    }
    if (present.has(person)) {
      overlapping.add(person);
    } else if (!moving.has(person)) {
      moving.set(person, row);
    }
  }
  return { moving: [...moving.values()], overlap: overlapping.size };
}

/**
 * Who moves when `source` is merged into `target`. The preview and the merge
 * both read it, so the numbers on screen are the ones that come out.
 */
export async function planTransfer(
  ctx: QueryCtx,
  { source, target }: MergePair
): Promise<TransferPlan> {
  const [votesLeaving, votesStaying, followsLeaving, followsStaying] =
    await Promise.all([
      votesOn(ctx, source._id, MAX_ROWS_LEAVING),
      votesOn(ctx, target._id),
      followsOf(ctx, source._id, MAX_ROWS_LEAVING),
      followsOf(ctx, target._id),
    ]);
  const votes = newcomers(votesLeaving, votesStaying);
  let result = await voteCountsOf(ctx, target);
  for (const { voteType } of votes.moving) {
    result = countsWith(result, { by: 1, voteType });
  }
  return {
    follows: newcomers(followsLeaving, followsStaying).moving,
    overlap: votes.overlap,
    result,
    votes: votes.moving,
  };
}

/** Copies the people of the plan onto the target and says which rows it added. */
export async function transferPeople(
  ctx: MutationCtx,
  plan: TransferPlan,
  targetId: Id<"feedback">
) {
  const insertedVoteIds: Id<"feedbackVotes">[] = [];
  for (const { createdAt, externalUserId, userId, voteType } of plan.votes) {
    insertedVoteIds.push(
      await ctx.db.insert("feedbackVotes", {
        createdAt,
        externalUserId,
        feedbackId: targetId,
        userId,
        voteType,
      })
    );
  }
  const insertedSubscriptionIds: Id<"feedbackSubscriptions">[] = [];
  for (const { createdAt, externalUserId, userId } of plan.follows) {
    insertedSubscriptionIds.push(
      await ctx.db.insert("feedbackSubscriptions", {
        createdAt,
        externalUserId,
        feedbackId: targetId,
        userId,
      })
    );
  }
  return { insertedSubscriptionIds, insertedVoteIds };
}
