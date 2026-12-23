import { customer } from "@/features/feedback/testing/people";
import type {
  RequestCard,
  RequestDetail,
  RequestRow,
  RequestTag,
  RequestWorkspace,
  Stage,
} from "@/features/feedback/workspace/types";
import { toId, toOrgId } from "@/lib/convex-helpers";

export const NOW = new Date("2026-10-06T12:00:00Z").getTime();
export const DAY = 86_400_000;

const ORGANIZATION_ID = toOrgId("org-acme");

export const workspace = (
  change: Partial<RequestWorkspace> = {}
): RequestWorkspace => ({
  approvesFirst: false,
  id: ORGANIZATION_ID,
  isAdmin: true,
  isPublic: true,
  name: "Acme",
  slug: "acme",
  ...change,
});

export const stage = (
  semanticStatus: Stage["semanticStatus"],
  name: string
): Stage => ({
  _creationTime: NOW,
  _id: toId("organizationStatuses", `stage-${semanticStatus}`),
  color: "gray",
  createdAt: NOW,
  name,
  order: 0,
  organizationId: ORGANIZATION_ID,
  semanticStatus,
  updatedAt: NOW,
});

export const STAGES: Stage[] = [
  stage("open", "Backlog"),
  stage("under_review", "In Review"),
  stage("planned", "Planned"),
  stage("in_progress", "In progress"),
  stage("completed", "Shipped"),
  stage("closed", "Closed"),
];

export const tag = (id: string, name: string): RequestTag => ({
  _creationTime: NOW,
  _id: toId("tags", id),
  appliedByAi: false,
  color: "blue",
  createdAt: NOW,
  name,
  organizationId: ORGANIZATION_ID,
  slug: name.toLowerCase(),
  updatedAt: NOW,
});

const sharedFields = (id: string) => ({
  _creationTime: NOW,
  _id: toId("feedback", id),
  assignee: null,
  author: customer(),
  commentCount: 0,
  createdAt: NOW - DAY,
  description: "Reports are blinding at night.",
  downvoteCount: 0,
  hasVoted: false,
  isApproved: true,
  isMember: true,
  isPinned: false,
  isWaiting: true,
  milestones: [],
  noteCount: 0,
  organizationId: ORGANIZATION_ID,
  organizationStatusId: toId("organizationStatuses", "stage-open"),
  similarTo: null,
  status: "open" as const,
  tags: [],
  title: "Dark theme for reports",
  updatedAt: NOW - DAY,
  upvoteCount: 4,
  userVoteType: null,
  voteCount: 4,
});

/** A request as the list shows it. */
export const row = (
  id: string,
  change: Partial<RequestRow> = {}
): RequestRow => ({
  ...sharedFields(id),
  askedFrom: "portal",
  excerpt: "Reports are blinding at night.",
  organizationStatus: stage("open", "Backlog"),
  ...change,
});

/** The same request, as its own page shows it. */
export const detail = (change: Partial<RequestDetail> = {}): RequestDetail => ({
  ...sharedFields("dark"),
  addedBy: null,
  askedFrom: "portal",
  canChange: true,
  claim: null,
  decisionAuthor: null,
  isAuthor: false,
  lastClaim: null,
  mergedIn: [],
  mergedInto: null,
  organization: {
    _creationTime: NOW,
    _id: ORGANIZATION_ID,
    isPublic: true,
    name: "Acme",
    portal: {
      corners: 12,
      cover: "none",
      coverUrl: null,
      font: "instrument_sans",
      headline: "",
      spacing: 1,
    },
    slug: "acme",
  },
  organizationStatus: stage("open", "Backlog"),
  publication: "approved",
  release: null,
  role: "owner",
  stageSince: null,
  triage: null,
  ...change,
});

/** A request in a few words. */
export const card = (
  id: string,
  change: Partial<RequestCard> = {}
): RequestCard => ({
  _id: toId("feedback", id),
  askedFrom: "portal",
  author: customer(),
  commentCount: 0,
  createdAt: NOW - DAY,
  description: "Reports are blinding at night.",
  downvoteCount: 0,
  excerpt: "Reports are blinding at night.",
  noteCount: 0,
  organizationStatus: stage("open", "Backlog"),
  publication: "approved",
  status: "open",
  title: "Dark theme for reports",
  upvoteCount: 4,
  voteCount: 4,
  ...change,
});
