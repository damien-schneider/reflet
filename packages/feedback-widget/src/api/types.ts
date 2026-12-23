export interface Person {
  avatar?: string | null;
  name?: string | null;
}

export interface Idea {
  author?: Person | null;
  commentCount: number;
  createdAt: number;
  description: string;
  hasVoted: boolean;
  id: string;
  organizationStatus?: { name: string } | null;
  /** What the stage means, whatever the team calls it. */
  status: string;
  title: string;
  voteCount: number;
}

export interface IdeaPage {
  hasMore: boolean;
  items: Idea[];
}

export type IdeaSort = "comments" | "newest" | "votes";

export interface SimilarIdea {
  _id: string;
  status: string;
  title: string;
  voteCount: number;
}

export interface Reply {
  author?: Person | null;
  body: string;
  createdAt: number;
  /** Its author or the team took it back. The answers to it stay. */
  deletedAt?: number;
  id: string;
  isTeam?: boolean;
}

export interface Comment extends Reply {
  replies: Reply[];
}

export interface RoadmapLane {
  id: string;
  items: { id: string; title: string; voteCount: number }[];
  name: string;
  semanticStatus?: string;
}

export interface CreatedIdea {
  feedbackId: string;
  isApproved: boolean;
}

export interface VoteResult {
  voteCount: number;
  voted: boolean;
}
