import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { normalizeEmail } from "../email/suppression";
import { feedbackTables } from "../feedback/tableFields";
import {
  feedbackStatus,
  supportConversationStatus,
} from "../shared/validators";
import { hasProvenAddress } from "./email_proof";
import type { PersonIdentity } from "./identity";
import type { ProfileScope } from "./known_author";

/** Counting stops here, so `hasMore` means "100+". */
const COUNT_LIMIT = 100;
const LATEST_SHOWN = 5;
/** Votes are not stored per workspace, so read past the ones from others. */
const VOTES_READ = 200;
/** Each of these needs its messages checked for proof of the address. */
const SAME_ADDRESS_READ = 20;

const requestSummary = {
  id: v.id("feedback"),
  stage: v.union(v.object({ color: v.string(), name: v.string() }), v.null()),
  status: feedbackStatus,
  title: v.string(),
};

const askedRequest = v.object({ ...requestSummary, createdAt: v.number() });

const votedRequest = v.object({
  ...requestSummary,
  votedAt: v.number(),
  voteType: feedbackTables.feedbackVotes.validator.fields.voteType,
});

const heldConversation = v.object({
  id: v.id("supportConversations"),
  lastMessageAt: v.number(),
  preview: v.optional(v.string()),
  status: supportConversationStatus,
  subject: v.optional(v.string()),
});

export const personActivity = {
  /** Null for members, who have no inbox. */
  conversations: v.union(
    v.object({
      count: v.number(),
      hasMore: v.boolean(),
      latest: v.array(heldConversation),
    }),
    v.null()
  ),
  requests: v.object({
    count: v.number(),
    hasMore: v.boolean(),
    latest: v.array(askedRequest),
  }),
  /** Requests by others. A vote on one's own request is automatic. */
  votes: v.object({
    count: v.number(),
    hasMore: v.boolean(),
    latest: v.array(votedRequest),
  }),
};

export interface CastVote {
  feedback: Doc<"feedback">;
  vote: Doc<"feedbackVotes">;
}

/** What a person did in one workspace, newest first. */
export interface PersonHistory {
  conversations: Doc<"supportConversations">[];
  requests: Doc<"feedback">[];
  votes: CastVote[];
}

const isLiveIn = (
  organizationId: Id<"organizations">,
  feedback: Doc<"feedback"> | null
): feedback is Doc<"feedback"> =>
  feedback?.organizationId === organizationId &&
  !(feedback.deletedAt || feedback.isMerged);

/** Two records of one person can point at the same thing. */
const uniqueBy = <Row>(rows: Row[], idOf: (row: Row) => string): Row[] => [
  ...new Map(rows.map((row) => [idOf(row), row])).values(),
];

const requestsByAuthor = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  authorId: string
) =>
  ctx.db
    .query("feedback")
    .withIndex("by_org_author", (q) =>
      q.eq("organizationId", organizationId).eq("authorId", authorId)
    )
    .order("desc")
    .take(COUNT_LIMIT + 1);

const loadRequests = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  identity: PersonIdentity
): Promise<Doc<"feedback">[]> => {
  const { account, anonymousId, externalUser, unsignedRequest } = identity;
  const { organizationId } = scope;
  const sources = await Promise.all([
    account ? requestsByAuthor(ctx, organizationId, account._id) : [],
    anonymousId ? requestsByAuthor(ctx, organizationId, anonymousId) : [],
    externalUser
      ? ctx.db
          .query("feedback")
          .withIndex("by_external_user", (q) =>
            q.eq("externalUserId", externalUser._id)
          )
          .order("desc")
          .take(COUNT_LIMIT + 1)
      : [],
  ]);
  const found = [
    ...sources.flat(),
    ...(unsignedRequest && !anonymousId ? [unsignedRequest] : []),
  ];
  return uniqueBy(found, (feedback) => feedback._id)
    .filter((feedback) => isLiveIn(organizationId, feedback))
    .sort((a, b) => b.createdAt - a.createdAt);
};

const loadVotes = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  identity: PersonIdentity
): Promise<CastVote[]> => {
  const { account, externalUser } = identity;
  const sources = await Promise.all([
    account
      ? ctx.db
          .query("feedbackVotes")
          .withIndex("by_user", (q) => q.eq("userId", account._id))
          .order("desc")
          .take(VOTES_READ)
      : [],
    externalUser
      ? ctx.db
          .query("feedbackVotes")
          .withIndex("by_external_user", (q) =>
            q.eq("externalUserId", externalUser._id)
          )
          .order("desc")
          .take(VOTES_READ)
      : [],
  ]);
  const cast = await Promise.all(
    sources.flat().map(async (vote) => {
      const feedback = await ctx.db.get(vote.feedbackId);
      const isOwn =
        (account && feedback?.authorId === account._id) ||
        (externalUser && feedback?.externalUserId === externalUser._id);
      return isLiveIn(scope.organizationId, feedback) && !isOwn
        ? { feedback, vote }
        : null;
    })
  );
  return uniqueBy(
    cast.filter((entry) => entry !== null),
    ({ feedback }) => feedback._id
  ).sort((a, b) => b.vote.createdAt - a.vote.createdAt);
};

const conversationsFromAddress = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  email: string
): Promise<Doc<"supportConversations">[]> => {
  const claimed = await ctx.db
    .query("supportConversations")
    .withIndex("by_org_guest_email", (q) =>
      q.eq("organizationId", organizationId).eq("guestEmail", email)
    )
    .order("desc")
    .take(SAME_ADDRESS_READ);
  const proven = await Promise.all(
    claimed.map((conversation) => hasProvenAddress(ctx, conversation))
  );
  return claimed.filter((_, index) => proven[index]);
};

const loadConversations = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  identity: PersonIdentity
): Promise<Doc<"supportConversations">[]> => {
  if (!scope.isAdmin) {
    return [];
  }
  const { account, email, guestConversation, isEmailConfirmed } = identity;
  const { organizationId } = scope;
  const guestId = guestConversation?.guestId;
  const sources = await Promise.all([
    account
      ? ctx.db
          .query("supportConversations")
          .withIndex("by_org_user", (q) =>
            q.eq("organizationId", organizationId).eq("userId", account._id)
          )
          .order("desc")
          .take(COUNT_LIMIT + 1)
      : [],
    guestId
      ? ctx.db
          .query("supportConversations")
          .withIndex("by_guest", (q) => q.eq("guestId", guestId))
          .order("desc")
          .take(COUNT_LIMIT + 1)
      : [],
    email && isEmailConfirmed
      ? conversationsFromAddress(ctx, organizationId, normalizeEmail(email))
      : [],
  ]);
  const own = sources
    .flat()
    .filter((conversation) => conversation.organizationId === organizationId);
  return uniqueBy(own, (conversation) => conversation._id).sort(
    (a, b) => b.lastMessageAt - a.lastMessageAt
  );
};

export const loadHistory = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  identity: PersonIdentity
): Promise<PersonHistory> => {
  const [conversations, requests, votes] = await Promise.all([
    loadConversations(ctx, scope, identity),
    loadRequests(ctx, scope, identity),
    loadVotes(ctx, scope, identity),
  ]);
  return { conversations, requests, votes };
};

const summarizeRequest = async (ctx: QueryCtx, feedback: Doc<"feedback">) => {
  const stage =
    feedback.organizationStatusId &&
    (await ctx.db.get(feedback.organizationStatusId));
  return {
    id: feedback._id,
    stage: stage ? { color: stage.color, name: stage.name } : null,
    status: feedback.status,
    title: feedback.title,
  };
};

const summarize = async <Row, Item>(
  rows: Row[],
  present: (row: Row) => Item | Promise<Item>
) => ({
  count: Math.min(rows.length, COUNT_LIMIT),
  hasMore: rows.length > COUNT_LIMIT,
  latest: await Promise.all(rows.slice(0, LATEST_SHOWN).map(present)),
});

export const presentHistory = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  history: PersonHistory
) => ({
  conversations: scope.isAdmin
    ? await summarize(
        history.conversations,
        (conversation): Infer<typeof heldConversation> => ({
          id: conversation._id,
          lastMessageAt: conversation.lastMessageAt,
          preview: conversation.lastMessagePreview,
          status: conversation.status,
          subject: conversation.subject,
        })
      )
    : null,
  requests: await summarize(history.requests, async (feedback) => ({
    ...(await summarizeRequest(ctx, feedback)),
    createdAt: feedback.createdAt,
  })),
  votes: await summarize(history.votes, async ({ feedback, vote }) => ({
    ...(await summarizeRequest(ctx, feedback)),
    votedAt: vote.createdAt,
    voteType: vote.voteType,
  })),
});
