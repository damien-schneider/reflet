import type { Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import type { AudiencePage, AudienceRequest } from "../audience";
import type { AudienceReader, Candidate, Source } from "./page_writer";
import { createPageWriter } from "./page_writer";

const PAGE_SIZE = 100;

interface StoredCandidate extends Candidate {
  createdAt: number;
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
): Promise<StoredCandidate[]> => {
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
): Promise<StoredCandidate[]> => {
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

/** Reads everybody who asked or subscribed, whoever they are. */
export const createPublicReader = (
  ctx: QueryCtx,
  request: AudienceRequest
): AudienceReader => {
  const sources = sourcesOf(request);
  const addCandidate = createPageWriter(ctx, request.organizationId);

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
