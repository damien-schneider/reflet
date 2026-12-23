import type {
  Comparison,
  QueuedPair,
} from "@/features/feedback/compare/pair/merge-direction";
import type { MergePreview } from "@/features/feedback/compare/pair/outcome-lines";
import { customer } from "@/features/feedback/testing/people";
import { card, DAY, NOW } from "@/features/feedback/testing/requests";
import type { RequestCard } from "@/features/feedback/workspace/types";
import { toId } from "@/lib/convex-helpers";

/** Eva asked again for what Ada asked for first. */
export const DARK = card("dark", { title: "Dark theme for reports" });
export const NIGHT = card("night", {
  author: customer({ name: "Eva Lund" }),
  createdAt: NOW - 2 * DAY,
  title: "Night mode in reports",
  upvoteCount: 2,
  voteCount: 2,
});

export const pair = (
  id: string,
  [feedbackA, feedbackB]: readonly [RequestCard, RequestCard] = [NIGHT, DARK]
): QueuedPair => ({
  _id: toId("duplicatePairs", id),
  detectedAt: NOW,
  feedbackA,
  feedbackB,
  similarityScore: 0.86,
  suggestion: { because: "votes", stays: DARK._id },
});

export const comparison = (change: Partial<Comparison> = {}): Comparison => ({
  canMerge: true,
  first: NIGHT,
  pairId: toId("duplicatePairs", "p1"),
  second: DARK,
  similarityScore: 0.86,
  suggestion: { because: "votes", stays: DARK._id },
  ...change,
});

export const preview = (change: Partial<MergePreview> = {}): MergePreview => ({
  followersMoving: 1,
  movingAgainst: 0,
  movingFor: 1,
  notesStaying: 0,
  overlap: 1,
  repliesStaying: 2,
  resultVotes: 5,
  ...change,
});
