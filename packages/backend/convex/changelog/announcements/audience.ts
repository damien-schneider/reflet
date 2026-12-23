import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { isGloballySuppressed } from "../../email/suppression";
import { participantKey } from "../../feedback/voting/participant";
import type { Reach } from "../../notifications/team_alerts";
import { subscriberAddress } from "../subscribers/addresses";
import type { Asker } from "./reachability";
import { reachAsker } from "./reachability";

const PAGE_SIZE = 100;

/** Why somebody is told, strongest first: they asked, or they follow the changelog. */
export const audienceReason = v.union(
  v.literal("author"),
  v.literal("voter"),
  v.literal("follower"),
  v.literal("subscriber")
);

export type AudienceReason = Infer<typeof audienceReason>;

const REASON_RANK: Record<AudienceReason, number> = {
  author: 0,
  follower: 2,
  subscriber: 3,
  voter: 1,
};

export const audienceRequestFields = {
  emailSubscribers: v.boolean(),
  organizationId: v.id("organizations"),
  /** Requests whose author, voters and followers are told. Empty for nobody. */
  requestIds: v.array(v.id("feedback")),
};

export const audienceCursor = v.object({
  after: v.number(),
  source: v.number(),
});

export const audiencePage = v.object({
  members: v.array(
    v.object({
      email: v.string(),
      reason: audienceReason,
      requestId: v.optional(v.id("feedback")),
      subscriberToken: v.optional(v.string()),
    })
  ),
  next: v.union(audienceCursor, v.null()),
  unreachable: v.array(
    v.object({
      person: v.string(),
      why: v.union(v.literal("no_verified_email"), v.literal("turned_off")),
    })
  ),
});

const audienceRequest = v.object(audienceRequestFields);

type AudienceRequest = Infer<typeof audienceRequest>;
type AudienceCursor = Infer<typeof audienceCursor>;
type AudiencePage = Infer<typeof audiencePage>;
type AudienceMember = AudiencePage["members"][number];

export const AUDIENCE_START: AudienceCursor = { after: 0, source: 0 };

type Source =
  | { reason: "author" | "follower" | "voter"; requestId: Id<"feedback"> }
  | { reason: "subscriber" };

interface Candidate {
  asker?: Asker;
  createdAt: number;
  subscriber?: Doc<"changelogSubscribers">;
}

const sourcesOf = (request: AudienceRequest): Source[] => [
  ...request.requestIds.flatMap((requestId): Source[] => [
    { reason: "author", requestId },
    { reason: "voter", requestId },
    { reason: "follower", requestId },
  ]),
  ...(request.emailSubscribers ? [{ reason: "subscriber" as const }] : []),
];

const authorOf = async (
  ctx: QueryCtx,
  requestId: Id<"feedback">
): Promise<Candidate[]> => {
  const request = await ctx.db.get(requestId);
  return request
    ? [
        {
          asker: {
            externalUserId: request.externalUserId,
            userId: request.authorId,
          },
          createdAt: request._creationTime,
        },
      ]
    : [];
};

const readCandidates = async (
  ctx: QueryCtx,
  request: AudienceRequest,
  page: { after: number; count: number; source: Source }
): Promise<Candidate[]> => {
  const { after, count, source } = page;
  switch (source.reason) {
    case "author":
      return await authorOf(ctx, source.requestId);
    case "voter": {
      const votes = await ctx.db
        .query("feedbackVotes")
        .withIndex("by_feedback_type", (q) =>
          q
            .eq("feedbackId", source.requestId)
            .eq("voteType", "upvote")
            .gt("_creationTime", after)
        )
        .take(count);
      return votes.map((asker) => ({ asker, createdAt: asker._creationTime }));
    }
    case "follower": {
      const follows = await ctx.db
        .query("feedbackSubscriptions")
        .withIndex("by_feedback", (q) =>
          q.eq("feedbackId", source.requestId).gt("_creationTime", after)
        )
        .take(count);
      return follows.map((asker) => ({
        asker,
        createdAt: asker._creationTime,
      }));
    }
    default: {
      const subscribers = await ctx.db
        .query("changelogSubscribers")
        .withIndex("by_organization", (q) =>
          q
            .eq("organizationId", request.organizationId)
            .gt("_creationTime", after)
        )
        .take(count);
      return subscribers.map((subscriber) => ({
        createdAt: subscriber._creationTime,
        subscriber,
      }));
    }
  }
};

/** A confirmed subscriber's address, unless it asked not to be emailed. */
const subscriberMember = async (
  ctx: QueryCtx,
  subscriber: Doc<"changelogSubscribers">
): Promise<AudienceMember | null> => {
  if (subscriber.confirmationToken ?? subscriber.unsubscribedAt) {
    return null;
  }
  const email = await subscriberAddress(ctx, subscriber);
  return email && !(await isGloballySuppressed(ctx, email))
    ? {
        email,
        reason: "subscriber",
        subscriberToken: subscriber.unsubscribeToken,
      }
    : null;
};

export type AudienceReader = (cursor: AudienceCursor) => Promise<AudiencePage>;

/** Looks each person up once, however many requests they voted on. */
const createReachLookup = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): ((person: string, asker: Asker) => Promise<Reach | null>) => {
  const known = new Map<string, Promise<Reach | null>>();
  return (person, asker) => {
    const found = known.get(person) ?? reachAsker(ctx, organizationId, asker);
    known.set(person, found);
    return found;
  };
};

/**
 * Reads who a release is announced to, a page at a time. Counting before a
 * publish and sending after it both go through here, so the numbers agree.
 */
export const createAudienceReader = (
  ctx: QueryCtx,
  request: AudienceRequest
): AudienceReader => {
  const sources = sourcesOf(request);
  const reach = createReachLookup(ctx, request.organizationId);
  const addCandidate = async (
    page: AudiencePage,
    source: Source,
    { asker, subscriber }: Candidate
  ): Promise<void> => {
    if (subscriber) {
      const member = await subscriberMember(ctx, subscriber);
      page.members.push(...(member ? [member] : []));
      return;
    }
    const person = asker ? participantKey(asker) : undefined;
    const answer = asker && person ? await reach(person, asker) : null;
    if (!(answer && person && "requestId" in source)) {
      return;
    }
    if ("email" in answer) {
      page.members.push({ email: answer.email, ...source });
    } else {
      page.unreachable.push({ person, why: answer.unreachable });
    }
  };

  return async (cursor) => {
    const page: AudiencePage = { members: [], next: null, unreachable: [] };
    let { after, source: index } = cursor;
    let left = PAGE_SIZE;
    let source = sources[index];
    while (source && left > 0) {
      const candidates = await readCandidates(ctx, request, {
        after,
        count: left,
        source,
      });
      for (const candidate of candidates) {
        await addCandidate(page, source, candidate);
      }
      const last = candidates.at(-1);
      const mayHaveMore = last && candidates.length === left;
      after = mayHaveMore && source.reason !== "author" ? last.createdAt : 0;
      index = after === 0 ? index + 1 : index;
      left -= candidates.length + 1;
      source = sources[index];
    }
    page.next = source ? { after, source: index } : null;
    return page;
  };
};

export const releaseRecipient = v.object({
  email: v.string(),
  reason: audienceReason,
  requestIds: v.array(v.id("feedback")),
  subscriberToken: v.optional(v.string()),
});

export type ReleaseRecipient = Infer<typeof releaseRecipient>;

/** One recipient per address, whatever the number of ways it was reached. */
export const addToAudience = (
  audience: Map<string, ReleaseRecipient>,
  members: AudienceMember[]
): void => {
  for (const { email, reason, requestId, subscriberToken } of members) {
    const known = audience.get(email);
    const requestIds = new Set(known?.requestIds);
    if (requestId) {
      requestIds.add(requestId);
    }
    audience.set(email, {
      email,
      reason:
        known && REASON_RANK[known.reason] <= REASON_RANK[reason]
          ? known.reason
          : reason,
      requestIds: [...requestIds],
      subscriberToken: known?.subscriberToken ?? subscriberToken,
    });
  }
};
