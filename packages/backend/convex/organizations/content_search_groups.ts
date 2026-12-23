import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { releaseExcerpt } from "../changelog/release_text";
import { externalPerson, personValidator } from "../feedback/people/person";
import { excerptOf } from "../feedback/rows/excerpt";
import {
  feedbackStatus,
  supportConversationStatus,
} from "../shared/validators";
import { resolveConversationPerson } from "../support/people";
import { surveyStatusValidator } from "../surveys/tableFields";

const MAX_SNIPPET_LENGTH = 200;
/** Trashed and merged rows are still indexed, so read a few more than shown. */
const READ_LIMIT = 50;

export interface ContentSearch {
  limit: number;
  organizationId: Id<"organizations">;
  text: string;
}

export const requestResult = v.object({
  id: v.id("feedback"),
  snippet: v.string(),
  stage: v.union(v.object({ color: v.string(), name: v.string() }), v.null()),
  status: feedbackStatus,
  title: v.string(),
});

export const conversationResult = v.object({
  email: v.optional(v.string()),
  id: v.id("supportConversations"),
  image: v.optional(v.string()),
  lastMessageAt: v.number(),
  name: v.optional(v.string()),
  snippet: v.optional(v.string()),
  status: supportConversationStatus,
  subject: v.optional(v.string()),
});

export const personResult = v.object({
  ...personValidator.fields,
  id: v.id("externalUsers"),
});

export const releaseResult = v.object({
  id: v.id("releases"),
  publishedAt: v.optional(v.number()),
  scheduledAt: v.optional(v.number()),
  snippet: v.string(),
  state: v.union(
    v.literal("draft"),
    v.literal("scheduled"),
    v.literal("published")
  ),
  title: v.string(),
  version: v.optional(v.string()),
});

export const surveyResult = v.object({
  id: v.id("surveys"),
  responseCount: v.number(),
  status: surveyStatusValidator,
  title: v.string(),
});

interface ResultGroup<T> {
  hasMore: boolean;
  items: T[];
}

/** Rows in the order given, each once, cut to what the dialog shows. */
const toGroup = async <Row extends { _id: string }, Item>(
  rows: Row[],
  limit: number,
  present: (row: Row) => Item | Promise<Item>
): Promise<ResultGroup<Item>> => {
  const unique = [...new Map(rows.map((row) => [row._id, row])).values()];
  return {
    hasMore: unique.length > limit,
    items: await Promise.all(unique.slice(0, limit).map(present)),
  };
};

const presentRequest = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<Infer<typeof requestResult>> => {
  const stage =
    feedback.organizationStatusId &&
    (await ctx.db.get(feedback.organizationStatusId));
  return {
    id: feedback._id,
    snippet: excerptOf(feedback.description),
    stage: stage ? { color: stage.color, name: stage.name } : null,
    status: feedback.status,
    title: feedback.title,
  };
};

export const searchRequests = async (ctx: QueryCtx, search: ContentSearch) => {
  const { limit, organizationId, text } = search;
  const [byTitle, byDescription] = await Promise.all([
    ctx.db
      .query("feedback")
      .withSearchIndex("search_title", (q) =>
        q.search("title", text).eq("organizationId", organizationId)
      )
      .take(READ_LIMIT),
    ctx.db
      .query("feedback")
      .withSearchIndex("search_description", (q) =>
        q.search("description", text).eq("organizationId", organizationId)
      )
      .take(READ_LIMIT),
  ]);
  const live = [...byTitle, ...byDescription].filter(
    (feedback) => !(feedback.deletedAt || feedback.isMerged)
  );
  return await toGroup(live, limit, (feedback) =>
    presentRequest(ctx, feedback)
  );
};

const presentConversation = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">
): Promise<Infer<typeof conversationResult>> => {
  const person = await resolveConversationPerson(ctx, conversation);
  return {
    email: person?.email,
    id: conversation._id,
    image: person?.image,
    lastMessageAt: conversation.lastMessageAt,
    name: person?.name,
    snippet: conversation.lastMessagePreview,
    status: conversation.status,
    subject: conversation.subject,
  };
};

/** Looks at the subject, the last message and a guest's address. */
export const searchConversations = async (
  ctx: QueryCtx,
  search: ContentSearch
) => {
  const { limit, organizationId, text } = search;
  const matches = await Promise.all([
    ctx.db
      .query("supportConversations")
      .withSearchIndex("search_subject", (q) =>
        q.search("subject", text).eq("organizationId", organizationId)
      )
      .take(READ_LIMIT),
    ctx.db
      .query("supportConversations")
      .withSearchIndex("search_preview", (q) =>
        q
          .search("lastMessagePreview", text)
          .eq("organizationId", organizationId)
      )
      .take(READ_LIMIT),
    ctx.db
      .query("supportConversations")
      .withSearchIndex("search_guest_email", (q) =>
        q.search("guestEmail", text).eq("organizationId", organizationId)
      )
      .take(READ_LIMIT),
  ]);
  return await toGroup(matches.flat(), limit, (conversation) =>
    presentConversation(ctx, conversation)
  );
};

/** People the customer's own app told us about, by name or email. */
export const searchPeople = async (ctx: QueryCtx, search: ContentSearch) => {
  const { limit, organizationId, text } = search;
  const matches = await Promise.all([
    ctx.db
      .query("externalUsers")
      .withSearchIndex("search_name", (q) =>
        q.search("name", text).eq("organizationId", organizationId)
      )
      .take(READ_LIMIT),
    ctx.db
      .query("externalUsers")
      .withSearchIndex("search_email", (q) =>
        q.search("email", text).eq("organizationId", organizationId)
      )
      .take(READ_LIMIT),
  ]);
  return await toGroup(
    matches.flat(),
    limit,
    (user): Infer<typeof personResult> => ({
      ...externalPerson(user, true),
      id: user._id,
    })
  );
};

const releaseState = (
  release: Doc<"releases">
): Infer<typeof releaseResult>["state"] => {
  if (release.publishedAt !== undefined) {
    return "published";
  }
  return release.scheduledPublishAt === undefined ? "draft" : "scheduled";
};

export const searchReleases = async (ctx: QueryCtx, search: ContentSearch) => {
  const { limit, organizationId, text } = search;
  const releases = await ctx.db
    .query("releases")
    .withSearchIndex("search_title", (q) =>
      q.search("title", text).eq("organizationId", organizationId)
    )
    .take(READ_LIMIT);
  return await toGroup(
    releases,
    limit,
    (release): Infer<typeof releaseResult> => ({
      id: release._id,
      publishedAt: release.publishedAt,
      scheduledAt: release.scheduledPublishAt,
      snippet: releaseExcerpt(release.description ?? "", MAX_SNIPPET_LENGTH),
      state: releaseState(release),
      title: release.title,
      version: release.version,
    })
  );
};

export const searchSurveys = async (ctx: QueryCtx, search: ContentSearch) => {
  const { limit, organizationId, text } = search;
  const surveys = await ctx.db
    .query("surveys")
    .withSearchIndex("search_title", (q) =>
      q.search("title", text).eq("organizationId", organizationId)
    )
    .take(READ_LIMIT);
  return await toGroup(
    surveys,
    limit,
    (survey): Infer<typeof surveyResult> => ({
      id: survey._id,
      responseCount: survey.responseCount,
      status: survey.status,
      title: survey.title,
    })
  );
};
