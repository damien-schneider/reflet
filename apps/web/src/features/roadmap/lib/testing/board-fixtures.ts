import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type {
  BoardMilestone,
  BoardRequest,
  BoardStage,
} from "@/features/roadmap/lib/board";
import { toId } from "@/lib/convex-helpers";
import type { StageStatus } from "@/lib/stage";

const organizationId: Id<"organizations"> = toId("organizations", "org");

export const stageId = (name: string): Id<"organizationStatuses"> =>
  toId("organizationStatuses", name);

export const requestId = (name: string): Id<"feedback"> =>
  toId("feedback", name);

export const makeStage = (
  name: string,
  semanticStatus: StageStatus,
  order = 0
): BoardStage => ({
  _creationTime: 0,
  _id: stageId(name),
  color: "gray",
  createdAt: 0,
  name,
  order,
  organizationId,
  semanticStatus,
  updatedAt: 0,
});

const nobody: BoardRequest["author"] = {
  company: null,
  image: null,
  kind: "visitor",
  name: null,
  trust: null,
};

export const makeRequest = (
  name: string,
  stage: BoardStage,
  changes: Partial<BoardRequest> = {}
): BoardRequest => ({
  _creationTime: 0,
  _id: requestId(name),
  askedFrom: null,
  assignee: null,
  author: nobody,
  commentCount: 0,
  createdAt: 0,
  description: "",
  downvoteCount: 0,
  excerpt: "",
  hasVoted: false,
  isApproved: true,
  isMember: true,
  isMerged: false,
  isPinned: false,
  isWaiting: false,
  milestones: [],
  noteCount: 0,
  organizationId,
  organizationStatus: null,
  organizationStatusId: stage._id,
  similarTo: null,
  status: stage.semanticStatus,
  tags: [],
  title: name,
  updatedAt: 0,
  upvoteCount: 0,
  userVoteType: null,
  voteCount: 0,
  ...changes,
});

export const makeMilestone = (
  name: string,
  changes: Partial<BoardMilestone> = {}
): BoardMilestone => ({
  _creationTime: 0,
  _id: toId("milestones", name),
  color: "gray",
  createdAt: 0,
  feedbackPreview: [],
  isPublic: true,
  name,
  order: 0,
  organizationId,
  progress: { completed: 0, inProgress: 0, percentage: 0, total: 0 },
  status: "active",
  timeHorizon: "now",
  updatedAt: 0,
  ...changes,
});

/** Backlog, Planned and Shipped, with a, b and c in Backlog and d in Shipped. */
export function makeBoard() {
  const backlog = makeStage("Backlog", "open");
  const planned = makeStage("Planned", "planned");
  const done = makeStage("Shipped", "completed");
  const requests = [
    makeRequest("a", backlog, { voteCount: 30 }),
    makeRequest("b", backlog, { voteCount: 20 }),
    makeRequest("c", backlog, { voteCount: 10 }),
    makeRequest("d", done, { voteCount: 5 }),
  ];
  return { backlog, done, planned, requests, stages: [done, backlog, planned] };
}
