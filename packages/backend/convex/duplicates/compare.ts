import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { teamIdsOf } from "../feedback/first_answer";
import { createPersonResolver } from "../feedback/people/person";
import type { RequestCard } from "../feedback/rows/request_card";
import { requestCard, requestCardOf } from "../feedback/rows/request_card";
import { linkTarget, newestRequests, stillLinkable } from "../roadmap/linkable";
import { requireOrgMember } from "../shared/access";
import { planTransfer } from "./merging/transfer";
import { isMergeable, pairBetween, staying } from "./pairs";
import { countShared, tellingWords } from "./telling_words";

const MAX_RESULTS = 8;
const MAX_SCANNED = 40;

/** Why the suggested request should stay. */
export const stayReason = v.union(
  v.literal("age"),
  v.literal("public"),
  v.literal("stage"),
  v.literal("votes")
);

const comparison = v.object({
  canMerge: v.boolean(),
  first: requestCard,
  pairId: v.union(v.id("duplicatePairs"), v.null()),
  second: requestCard,
  similarityScore: v.union(v.number(), v.null()),
  suggestion: v.object({
    because: stayReason,
    stays: v.id("feedback"),
  }),
});

/** One card builder for a whole answer, so each person is read once. */
export async function cardReader(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<(feedback: Doc<"feedback">) => Promise<RequestCard>> {
  const teamIds = await teamIdsOf(ctx, organizationId);
  const people = createPersonResolver(ctx, { isMember: true, teamIds });
  return (feedback) => requestCardOf(ctx, feedback, { people, teamIds });
}

async function mergeableRequest(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Doc<"feedback"> | null> {
  const feedback = await ctx.db.get(feedbackId);
  return isMergeable(feedback) ? feedback : null;
}

/**
 * Any two requests side by side, found as similar or picked by hand. Null when
 * one of them is gone, already merged, or in another workspace.
 */
export const get = query({
  args: { firstId: v.id("feedback"), secondId: v.id("feedback") },
  handler: async (ctx, args): Promise<Infer<typeof comparison> | null> => {
    const first = await mergeableRequest(ctx, args.firstId);
    if (!first) {
      return null;
    }
    const { isAdmin } = await requireOrgMember(ctx, first.organizationId);
    const second = await mergeableRequest(ctx, args.secondId);
    if (
      second?.organizationId !== first.organizationId ||
      second._id === first._id
    ) {
      return null;
    }
    const pair = await pairBetween(ctx, first._id, second._id);
    const cardOf = await cardReader(ctx, first.organizationId);
    const { because, stays } = staying(first, second);
    return {
      canMerge: isAdmin,
      first: await cardOf(first),
      pairId: pair?._id ?? null,
      second: await cardOf(second),
      similarityScore: pair?.similarityScore ?? null,
      suggestion: { because, stays: stays._id },
    };
  },
  returns: v.union(comparison, v.null()),
});

/** What merging `source` into `target` would do, counted like the merge itself. */
export const previewMerge = query({
  args: {
    sourceFeedbackId: v.id("feedback"),
    targetFeedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    const source = await mergeableRequest(ctx, args.sourceFeedbackId);
    if (!source) {
      return null;
    }
    await requireOrgMember(ctx, source.organizationId);
    const target = await mergeableRequest(ctx, args.targetFeedbackId);
    if (
      target?.organizationId !== source.organizationId ||
      target._id === source._id
    ) {
      return null;
    }
    const plan = await planTransfer(ctx, { source, target });
    const movingFor = plan.votes.filter(
      (vote) => vote.voteType === "upvote"
    ).length;
    const { downvoteCount, upvoteCount } = plan.result;
    return {
      followersMoving: plan.follows.length,
      movingAgainst: plan.votes.length - movingFor,
      movingFor,
      notesStaying: source.noteCount ?? 0,
      overlap: plan.overlap,
      repliesStaying: source.commentCount,
      resultVotes: upvoteCount - downvoteCount,
    };
  },
  returns: v.union(
    v.object({
      followersMoving: v.number(),
      movingAgainst: v.number(),
      movingFor: v.number(),
      notesStaying: v.number(),
      overlap: v.number(),
      repliesStaying: v.number(),
      resultVotes: v.number(),
    }),
    v.null()
  ),
});

/** The requests that share the most words with the text, then as the search ranks them. */
async function searchRequests(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  words: string[]
): Promise<Doc<"feedback">[]> {
  if (words.length === 0) {
    return [];
  }
  const text = words.join(" ");
  const [byTitle, byDescription] = await Promise.all([
    ctx.db
      .query("feedback")
      .withSearchIndex("search_title", (q) =>
        q.search("title", text).eq("organizationId", organizationId)
      )
      .take(MAX_SCANNED),
    ctx.db
      .query("feedback")
      .withSearchIndex("search_description", (q) =>
        q.search("description", text).eq("organizationId", organizationId)
      )
      .take(MAX_SCANNED),
  ]);
  const found = new Map(
    [...byTitle, ...byDescription].map((item) => [item._id, item])
  );
  return [...found.values()]
    .map((item) => ({
      item,
      shared: countShared(words, `${item.title} ${item.description}`),
    }))
    .sort((a, b) => b.shared - a.shared)
    .map(({ item }) => item);
}

/**
 * Finds requests to compare, to link, or close to a title somebody is typing.
 * Covers private and waiting requests, so it is for members. Without text it
 * suggests requests that resemble `similarTo`, or the newest ones that can
 * still be linked to `linkTo`.
 */
export const search = query({
  args: {
    linkTo: v.optional(linkTarget),
    organizationId: v.id("organizations"),
    similarTo: v.optional(v.id("feedback")),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const { linkTo, organizationId, similarTo } = args;
    await requireOrgMember(ctx, organizationId);
    const reference = similarTo ? await ctx.db.get(similarTo) : null;
    const isTheirs = reference?.organizationId === organizationId;
    const text = args.text.trim() || (isTheirs ? reference.title : "");
    const words = tellingWords(text);
    const candidates =
      linkTo && !text
        ? await newestRequests(ctx, organizationId)
        : await searchRequests(ctx, organizationId, words);
    const found = linkTo
      ? await stillLinkable(ctx, candidates, {
          limit: MAX_RESULTS,
          target: linkTo,
        })
      : candidates
          .filter((item) => isMergeable(item) && item._id !== similarTo)
          .slice(0, MAX_RESULTS);
    const cardOf = await cardReader(ctx, organizationId);
    return await Promise.all(found.map(cardOf));
  },
  returns: v.array(requestCard),
});
