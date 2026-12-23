import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { isWaitingForAnswer } from "../first_answer";
import { originOf, requestOrigin } from "../people/origin";
import type { PersonResolver } from "../people/person";
import { personValidator, teammateValidator } from "../people/person";
import { noteCountFor, projectFeedbackFor } from "../public_projection";
import { feedbackTables } from "../tableFields";
import type { VoteCounts, VoteType } from "../voting/vote_counts";
import { hasStoredCounters, voteCountsOf } from "../voting/vote_counts";
import { excerptOf } from "./excerpt";
import type { RequestMilestone, RequestTag, SimilarRequest } from "./links";
import { requestMilestone, requestTag, similarRequest } from "./links";
import { stageValidator, toStage } from "./request_card";

export const voteTypeOrNull = v.union(
  v.literal("upvote"),
  v.literal("downvote"),
  v.null()
);

export const requestDocFields = {
  ...feedbackTables.feedback.validator.fields,
  _creationTime: v.number(),
  _id: v.id("feedback"),
};

/** The address a reporter left is on the page of the request, not in lists. */
const { contactEmail, ...rowDocFields } = requestDocFields;

export const requestRow = v.object({
  ...rowDocFields,
  askedFrom: v.union(requestOrigin, v.null()),
  assignee: v.union(teammateValidator, v.null()),
  author: personValidator,
  downvoteCount: v.number(),
  excerpt: v.string(),
  hasVoted: v.boolean(),
  isMember: v.boolean(),
  isWaiting: v.boolean(),
  milestones: v.array(requestMilestone),
  /** Team notes, beside the replies of `commentCount`. Null for visitors. */
  noteCount: v.union(v.number(), v.null()),
  organizationStatus: v.union(stageValidator, v.null()),
  similarTo: v.union(similarRequest, v.null()),
  tags: v.array(requestTag),
  upvoteCount: v.number(),
  userVoteType: voteTypeOrNull,
});

export type RequestRow = Infer<typeof requestRow>;

export interface RowSources {
  columns: ReadonlyMap<Id<"organizationStatuses">, Doc<"organizationStatuses">>;
  isMember: boolean;
  milestones: ReadonlyMap<Id<"feedback">, RequestMilestone[]>;
  people: PersonResolver;
  similar: ReadonlyMap<Id<"feedback">, SimilarRequest>;
  tags: ReadonlyMap<Id<"feedback">, RequestTag[]>;
  teamIds: ReadonlySet<string>;
  votes: ReadonlyMap<Id<"feedback">, VoteType>;
}

/** What the page and the device sent, without the heavy parts of a report. */
const lightContext = (
  context: Doc<"feedback">["context"]
): Doc<"feedback">["context"] => {
  if (!context) {
    return;
  }
  const { consoleEvents, selections, ...light } = context;
  return light;
};

const projectRow = (
  feedback: Doc<"feedback">,
  isMember: boolean
): Omit<Doc<"feedback">, "contactEmail"> => {
  const { contactEmail, ...projected } = projectFeedbackFor(feedback, isMember);
  return isMember
    ? { ...projected, context: lightContext(projected.context) }
    : projected;
};

interface Progress {
  counts: VoteCounts;
  isWaiting: boolean;
}

/** From the stored fields alone, for older requests past the lookup budget. */
const roughProgress = (feedback: Doc<"feedback">): Progress => ({
  counts: {
    downvoteCount: feedback.downvoteCount ?? 0,
    upvoteCount: feedback.upvoteCount ?? Math.max(0, feedback.voteCount),
  },
  isWaiting: false,
});

async function progressOf(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  sources: RowSources
): Promise<Progress> {
  const [counts, isWaiting] = await Promise.all([
    voteCountsOf(ctx, feedback),
    sources.isMember && isWaitingForAnswer(ctx, feedback, sources.teamIds),
  ]);
  return { counts, isWaiting };
}

async function toRow(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  options: { isAffordable: boolean; sources: RowSources }
): Promise<RequestRow> {
  const { isAffordable, sources } = options;
  const { isMember, people } = sources;
  const { _id, assigneeId, organizationStatusId } = feedback;
  const userVoteType = sources.votes.get(_id) ?? null;
  const { counts, isWaiting } = isAffordable
    ? await progressOf(ctx, feedback, sources)
    : roughProgress(feedback);
  return {
    ...projectRow(feedback, isMember),
    ...counts,
    askedFrom: isMember ? originOf(feedback, sources.teamIds) : null,
    assignee: isMember ? await people.teammateOf(assigneeId) : null,
    author: await people.authorOf(feedback),
    excerpt: excerptOf(feedback.description),
    hasVoted: userVoteType !== null,
    isMember,
    isWaiting,
    milestones: sources.milestones.get(_id) ?? [],
    noteCount: noteCountFor(feedback, isMember),
    organizationStatus: toStage(
      organizationStatusId && sources.columns.get(organizationStatusId)
    ),
    similarTo: sources.similar.get(_id) ?? null,
    tags: sources.tags.get(_id) ?? [],
    userVoteType,
  };
}

/** Requests whose votes and history have to be read, because they predate the counters. */
const MAX_HISTORY_LOOKUPS = 400;

export async function toRows(
  ctx: QueryCtx,
  requests: Doc<"feedback">[],
  sources: RowSources
): Promise<RequestRow[]> {
  let lookups = 0;
  return await Promise.all(
    requests.map((feedback) => {
      lookups += hasStoredCounters(feedback) ? 0 : 1;
      const isAffordable =
        hasStoredCounters(feedback) || lookups <= MAX_HISTORY_LOOKUPS;
      return toRow(ctx, feedback, { isAffordable, sources });
    })
  );
}
