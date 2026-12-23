import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type {
  RequestCard,
  RequestId,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

/** Two requests side by side, with the one Reflet would keep. */
export type Comparison = NonNullable<
  FunctionReturnType<typeof api.duplicates.compare.get>
>;

export type QueuedPair = FunctionReturnType<
  typeof api.duplicates.merge.getPendingDuplicates
>[number];

export interface MergeDirection {
  /** Goes into the other one. */
  moves: RequestCard;
  /** Keeps its title and place, and takes the votes. */
  stays: RequestCard;
}

export const directionOf = (
  { first, second }: Pick<Comparison, "first" | "second">,
  staysId: RequestId
): MergeDirection =>
  first._id === staysId
    ? { moves: second, stays: first }
    : { moves: first, stays: second };

const STAY_REASONS: Record<Comparison["suggestion"]["because"], string> = {
  age: "Asked first",
  public: "Everyone sees it",
  stage: "Further along",
  votes: "More votes",
};

export const stayReason = (
  { suggestion: { because } }: Pick<Comparison, "suggestion">,
  { isPublic }: Pick<RequestWorkspace, "isPublic">
): string =>
  because === "public" && !isPublic
    ? "Approved already"
    : STAY_REASONS[because];

export const fromQueue = (
  { _id, feedbackA, feedbackB, similarityScore, suggestion }: QueuedPair,
  canMerge: boolean
): Comparison => ({
  canMerge,
  first: feedbackA,
  pairId: _id,
  second: feedbackB,
  similarityScore,
  suggestion,
});

const isOneOf = ({ feedbackA, feedbackB }: QueuedPair, id: string): boolean =>
  feedbackA._id === id || feedbackB._id === id;

/** Where two requests are in the queue, whichever comes first. -1 when not. */
export const queueIndex = (
  pairs: readonly QueuedPair[],
  firstId: string,
  secondId: string
): number =>
  pairs.findIndex((pair) => isOneOf(pair, firstId) && isOneOf(pair, secondId));
