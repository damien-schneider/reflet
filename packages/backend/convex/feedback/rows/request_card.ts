import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { organizationTables } from "../../organizations/tableFields";
import { feedbackStatus } from "../../shared/validators";
import { originOf, requestOrigin } from "../people/origin";
import type { PersonResolver } from "../people/person";
import { personValidator } from "../people/person";
import { publicationState } from "../property_values";
import { voteCountsOf } from "../voting/vote_counts";
import { excerptOf } from "./excerpt";

const MAX_CARD_CHARS = 1500;

export const stageValidator = v.object({
  _id: v.id("organizationStatuses"),
  color: organizationTables.organizationStatuses.validator.fields.color,
  icon: v.optional(v.string()),
  name: v.string(),
  semanticStatus: feedbackStatus,
});

export type Stage = Infer<typeof stageValidator>;

export const publicationValidator = v.union(
  v.literal("approved"),
  v.literal("internal"),
  v.literal("pending"),
  v.literal("rejected")
);

/** A request at a glance, for members: compare cards and search results. */
export const requestCard = v.object({
  _id: v.id("feedback"),
  askedFrom: requestOrigin,
  author: personValidator,
  commentCount: v.number(),
  createdAt: v.number(),
  description: v.string(),
  downvoteCount: v.number(),
  excerpt: v.string(),
  /** Team notes, beside the replies of `commentCount`. */
  noteCount: v.number(),
  organizationStatus: v.union(stageValidator, v.null()),
  publication: publicationValidator,
  status: feedbackStatus,
  title: v.string(),
  upvoteCount: v.number(),
  voteCount: v.number(),
});

export type RequestCard = Infer<typeof requestCard>;

export const toStage = (
  column: Doc<"organizationStatuses"> | null | undefined
): Stage | null =>
  column
    ? {
        _id: column._id,
        color: column.color,
        icon: column.icon,
        name: column.name,
        semanticStatus: column.semanticStatus,
      }
    : null;

export async function requestCardOf(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  reader: { people: PersonResolver; teamIds: ReadonlySet<string> }
): Promise<RequestCard> {
  const { organizationStatusId } = feedback;
  const [author, counts, column] = await Promise.all([
    reader.people.authorOf(feedback),
    voteCountsOf(ctx, feedback),
    organizationStatusId ? ctx.db.get(organizationStatusId) : null,
  ]);
  return {
    _id: feedback._id,
    askedFrom: originOf(feedback, reader.teamIds),
    author,
    commentCount: feedback.commentCount,
    createdAt: feedback.createdAt,
    description: feedback.description.slice(0, MAX_CARD_CHARS),
    excerpt: excerptOf(feedback.description),
    noteCount: feedback.noteCount ?? 0,
    organizationStatus: toStage(column),
    publication: publicationState(feedback),
    status: feedback.status,
    title: feedback.title,
    voteCount: feedback.voteCount,
    ...counts,
  };
}
