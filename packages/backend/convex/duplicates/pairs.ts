import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { publicationState } from "../feedback/property_values";
import { LIFECYCLE_RANK } from "../organizations/status_definitions";
import type { FeedbackStatusValue } from "../shared/validators";

const MAX_PAIRS_PER_REQUEST = 50;
const MAX_PENDING_SCANNED = 500;

/** Trashed or already-merged feedback can neither be merged nor offered as a duplicate. */
export const isMergeable = (
  feedback: Doc<"feedback"> | null
): feedback is Doc<"feedback"> =>
  feedback !== null && !(feedback.deletedAt || feedback.isMerged);

export async function pairsOf(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Doc<"duplicatePairs">[]> {
  const [asA, asB] = await Promise.all([
    ctx.db
      .query("duplicatePairs")
      .withIndex("by_feedback_a", (q) => q.eq("feedbackIdA", feedbackId))
      .take(MAX_PAIRS_PER_REQUEST),
    ctx.db
      .query("duplicatePairs")
      .withIndex("by_feedback_b", (q) => q.eq("feedbackIdB", feedbackId))
      .take(MAX_PAIRS_PER_REQUEST),
  ]);
  return [...asA, ...asB];
}

export const otherOf = (
  pair: Pick<Doc<"duplicatePairs">, "feedbackIdA" | "feedbackIdB">,
  feedbackId: Id<"feedback">
): Id<"feedback"> =>
  pair.feedbackIdA === feedbackId ? pair.feedbackIdB : pair.feedbackIdA;

/** The pair of two requests, whichever was found first. */
export async function pairBetween(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  otherId: Id<"feedback">
): Promise<Doc<"duplicatePairs"> | undefined> {
  const pairs = await pairsOf(ctx, feedbackId);
  return pairs.find((pair) => otherOf(pair, feedbackId) === otherId);
}

const progressOf = (status: FeedbackStatusValue): number =>
  status === "closed" ? -1 : LIFECYCLE_RANK[status];

export type StayReason = "age" | "public" | "stage" | "votes";

/**
 * Which of two requests should stay: the one everybody can open, then the one
 * whose work is further along, then the one more people want, then the older
 * one. Votes move along, so the people behind them must be able to follow.
 */
export function staying(
  a: Doc<"feedback">,
  b: Doc<"feedback">
): { because: StayReason; stays: Doc<"feedback"> } {
  const isPublicA = publicationState(a) === "approved";
  if (isPublicA !== (publicationState(b) === "approved")) {
    return { because: "public", stays: isPublicA ? a : b };
  }
  const progress = progressOf(a.status) - progressOf(b.status);
  if (progress !== 0) {
    return { because: "stage", stays: progress > 0 ? a : b };
  }
  const votes = a.voteCount - b.voteCount;
  if (votes !== 0) {
    return { because: "votes", stays: votes > 0 ? a : b };
  }
  return { because: "age", stays: a.createdAt <= b.createdAt ? a : b };
}

export interface PendingPair {
  a: Doc<"feedback">;
  b: Doc<"feedback">;
  pair: Doc<"duplicatePairs">;
}

/** Pairs nobody decided on yet, whose two requests are both still around. */
export async function pendingPairs(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<PendingPair[]> {
  const pairs = await ctx.db
    .query("duplicatePairs")
    .withIndex("by_organization_status", (q) =>
      q.eq("organizationId", organizationId).eq("status", "pending")
    )
    .order("desc")
    .take(MAX_PENDING_SCANNED);
  const loaded = await Promise.all(
    pairs.map(async (pair) => {
      const [a, b] = await Promise.all([
        ctx.db.get(pair.feedbackIdA),
        ctx.db.get(pair.feedbackIdB),
      ]);
      return isMergeable(a) && isMergeable(b) ? { a, b, pair } : null;
    })
  );
  return loaded.filter((item) => item !== null);
}
