import { api } from "@reflet/backend/convex/_generated/api";
import type { PortalIdea } from "@reflet/backend/convex/feedback/portal_idea";
import type { OptimisticLocalStore } from "convex/browser";
import type { FunctionArgs } from "convex/server";

const { listIdeas, listRoadmap, similarIdeas } = api.feedback.portal;

type VoteArgs = FunctionArgs<typeof api.feedback.votes.toggle>;
export type VoteType = VoteArgs["voteType"];

interface Votes {
  voteCount: number;
  voteType: VoteType | null;
}

const WEIGHT: Record<VoteType, number> = { downvote: -1, upvote: 1 };

const weightOf = (voteType: VoteType | null): number =>
  voteType ? WEIGHT[voteType] : 0;

/** The same vote again takes it back, the other one replaces it. */
export const afterVote = (
  { voteCount, voteType }: Votes,
  cast: VoteType
): Votes => {
  const next = voteType === cast ? null : cast;
  return {
    voteCount: voteCount - weightOf(voteType) + weightOf(next),
    voteType: next,
  };
};

const votedIn = (
  ideas: readonly PortalIdea[],
  { feedbackId, voteType }: VoteArgs
): PortalIdea[] =>
  ideas.map((idea) => {
    if (idea._id !== feedbackId) {
      return idea;
    }
    const votes = afterVote(idea, voteType);
    return { ...idea, ...votes, hasVoted: votes.voteType !== null };
  });

const showOnIdeaPage = (
  store: OptimisticLocalStore,
  { feedbackId, voteType }: VoteArgs
) => {
  const args = { id: feedbackId };
  const idea = store.getQuery(api.feedback.queries.get, args);
  if (!idea) {
    return;
  }
  const votes = afterVote(
    { voteCount: idea.voteCount, voteType: idea.userVoteType },
    voteType
  );
  store.setQuery(api.feedback.queries.get, args, {
    ...idea,
    hasVoted: votes.voteType !== null,
    userVoteType: votes.voteType,
    voteCount: votes.voteCount,
  });
};

/** The new number stands on every page of the portal before the server answers. */
export const showVote = (store: OptimisticLocalStore, vote: VoteArgs): void => {
  for (const { args, value } of store.getAllQueries(listIdeas)) {
    if (value) {
      store.setQuery(listIdeas, args, {
        ...value,
        items: votedIn(value.items, vote),
      });
    }
  }
  for (const { args, value } of store.getAllQueries(similarIdeas)) {
    if (value) {
      store.setQuery(similarIdeas, args, votedIn(value, vote));
    }
  }
  for (const { args, value } of store.getAllQueries(listRoadmap)) {
    if (value) {
      store.setQuery(listRoadmap, args, {
        ...value,
        inReview: {
          ...value.inReview,
          items: votedIn(value.inReview.items, vote),
        },
        lanes: value.lanes.map((lane) => ({
          ...lane,
          items: votedIn(lane.items, vote),
        })),
      });
    }
  }
  showOnIdeaPage(store, vote);
};
