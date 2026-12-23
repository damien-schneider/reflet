import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalQuery } from "../_generated/server";
import {
  categoryVisibleToViewer,
  getFeedbackCategories,
} from "./categories/visibility";
import type { publicAuthor } from "./detail_validator";
import { feedbackDetailValidator } from "./detail_validator";
import { toPagePathPattern } from "./page_path";
import { externalPerson } from "./people/person";
import { isFeedbackPublishable, publicationState } from "./property_values";
import { isFollowing } from "./voting/follows";
import { votesBy } from "./voting/toggle_vote";

const feedbackStatus = v.union(
  v.literal("open"),
  v.literal("under_review"),
  v.literal("planned"),
  v.literal("in_progress"),
  v.literal("completed"),
  v.literal("closed")
);

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 50;
/** As many requests as Pro allows. */
const MAX_REQUESTS_READ = 5000;

async function loadTags(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  isMember: boolean
) {
  const tags = await getFeedbackCategories(ctx, feedbackId, isMember);
  return tags.map((tag) => ({
    color: tag.color,
    id: tag._id,
    name: tag.name,
    slug: tag.slug,
  }));
}

async function loadAuthor(
  ctx: QueryCtx,
  externalUserId: Id<"externalUsers"> | undefined,
  includePrivateContext: boolean
): Promise<Infer<typeof publicAuthor> | null> {
  if (!externalUserId) {
    return null;
  }
  const extUser = await ctx.db.get(externalUserId);
  if (!extUser) {
    return null;
  }
  const person = externalPerson(extUser, includePrivateContext);
  return {
    avatar: person.image ?? undefined,
    email: person.email,
    isExternal: true,
    name: person.name ?? undefined,
  };
}

async function hasVotedOn(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  externalUserId: Id<"externalUsers"> | undefined
): Promise<boolean> {
  if (!externalUserId) {
    return false;
  }
  const votes = await votesBy(ctx, feedbackId, { externalUserId });
  return votes.length > 0;
}

function sortFeedback(
  items: Doc<"feedback">[],
  sortBy: "votes" | "newest" | "oldest" | "comments"
): void {
  switch (sortBy) {
    case "newest":
      items.sort((a, b) => b.createdAt - a.createdAt);
      break;
    case "oldest":
      items.sort((a, b) => a.createdAt - b.createdAt);
      break;
    case "comments":
      items.sort((a, b) => b.commentCount - a.commentCount);
      break;
    default:
      items.sort((a, b) => b.voteCount - a.voteCount);
      break;
  }

  items.sort(
    (a, b) => Number(b.isPinned ?? false) - Number(a.isPinned ?? false)
  );
}

async function filterByTag(
  ctx: QueryCtx,
  items: Doc<"feedback">[],
  options: { tagId: Id<"tags">; isMember: boolean }
): Promise<Doc<"feedback">[]> {
  const tag = await ctx.db.get(options.tagId);
  if (!categoryVisibleToViewer(tag, options.isMember)) {
    return [];
  }
  const links = await ctx.db
    .query("feedbackTags")
    .withIndex("by_tag", (q) => q.eq("tagId", options.tagId))
    .order("desc")
    .take(MAX_REQUESTS_READ);
  const tagged = new Set(links.map(({ feedbackId }) => feedbackId));
  return items.filter(({ _id }) => tagged.has(_id));
}

function filterByPagePath(
  items: Doc<"feedback">[],
  pagePath: string
): Doc<"feedback">[] {
  const requestedPattern = toPagePathPattern(pagePath);
  if (requestedPattern === null) {
    return [];
  }
  return items.filter((f) => {
    const url = f.context?.url;
    return url !== undefined && toPagePathPattern(url) === requestedPattern;
  });
}

function privateFeedbackFields(feedback: Doc<"feedback">) {
  return {
    assigneeId: feedback.assigneeId,
    claimedBy: feedback.claimedBy,
    context: feedback.context,
    githubHtmlUrl: feedback.githubHtmlUrl,
    githubIssueNumber: feedback.githubIssueNumber,
    isInternal: feedback.isInternal === true,
    publication: publicationState(feedback),
    syncedFromGithub: feedback.syncedFromGithub,
  };
}

interface FeedbackViewer {
  externalUserId?: Id<"externalUsers">;
  includePrivateContext: boolean;
}

async function toFeedbackItem(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  options: FeedbackViewer & {
    organizationStatus: Doc<"organizationStatuses"> | null | undefined;
  }
) {
  const { externalUserId, includePrivateContext, organizationStatus } = options;
  return {
    ...(includePrivateContext ? privateFeedbackFields(feedback) : {}),
    author: await loadAuthor(
      ctx,
      feedback.externalUserId,
      includePrivateContext
    ),
    commentCount: feedback.commentCount,
    completedAt: feedback.completedAt,
    createdAt: feedback.createdAt,
    description: feedback.description,
    hasVoted: await hasVotedOn(ctx, feedback._id, externalUserId),
    id: feedback._id,
    isPinned: feedback.isPinned,
    organizationStatus: organizationStatus
      ? {
          color: organizationStatus.color,
          id: organizationStatus._id,
          name: organizationStatus.name,
        }
      : null,
    status: feedback.status,
    tags: await loadTags(ctx, feedback._id, includePrivateContext),
    title: feedback.title,
    updatedAt: feedback.updatedAt,
    voteCount: feedback.voteCount,
  };
}

const feedbackListArgs = v.object({
  externalUserId: v.optional(v.id("externalUsers")),
  includePrivateContext: v.optional(v.boolean()),
  limit: v.optional(v.number()),
  offset: v.optional(v.number()),
  organizationId: v.id("organizations"),
  pagePath: v.optional(v.string()),
  search: v.optional(v.string()),
  sortBy: v.optional(
    v.union(
      v.literal("votes"),
      v.literal("newest"),
      v.literal("oldest"),
      v.literal("comments")
    )
  ),
  status: v.optional(feedbackStatus),
  statusId: v.optional(v.id("organizationStatuses")),
  tagId: v.optional(v.id("tags")),
});

type FeedbackListArgs = Infer<typeof feedbackListArgs>;

function matchesFilters(
  feedback: Doc<"feedback">,
  args: FeedbackListArgs
): boolean {
  const canRead =
    args.includePrivateContext === true || isFeedbackPublishable(feedback);
  const search = args.search?.toLowerCase();
  return (
    canRead &&
    feedback.organizationId === args.organizationId &&
    !feedback.deletedAt &&
    !feedback.isMerged &&
    (!args.statusId || feedback.organizationStatusId === args.statusId) &&
    (!args.status || feedback.status === args.status) &&
    (!search ||
      feedback.title.toLowerCase().includes(search) ||
      feedback.description.toLowerCase().includes(search))
  );
}

/** The newest requests of the stage or status asked for, oldest first. */
async function readRequests(
  ctx: QueryCtx,
  { organizationId, status, statusId }: FeedbackListArgs
): Promise<Doc<"feedback">[]> {
  const all = ctx.db.query("feedback");
  let wanted = all.withIndex("by_organization", (q) =>
    q.eq("organizationId", organizationId)
  );
  if (statusId) {
    wanted = all.withIndex("by_org_status_id", (q) =>
      q.eq("organizationStatusId", statusId)
    );
  } else if (status) {
    wanted = all.withIndex("by_org_status", (q) =>
      q.eq("organizationId", organizationId).eq("status", status)
    );
  }
  const newest = await wanted.order("desc").take(MAX_REQUESTS_READ);
  return newest.reverse();
}

/** What matches, sorted: the page is cut from it. */
async function findFeedback(
  ctx: QueryCtx,
  args: FeedbackListArgs
): Promise<Doc<"feedback">[]> {
  const requests = await readRequests(ctx, args);
  let found = requests.filter((feedback) => matchesFilters(feedback, args));
  if (args.pagePath) {
    found = filterByPagePath(found, args.pagePath);
  }
  if (args.tagId) {
    found = await filterByTag(ctx, found, {
      isMember: args.includePrivateContext === true,
      tagId: args.tagId,
    });
  }
  sortFeedback(found, args.sortBy ?? "votes");
  return found;
}

export const listFeedbackByOrganization = internalQuery({
  args: feedbackListArgs,
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return { hasMore: false, items: [], total: 0 };
    }

    const found = await findFeedback(ctx, args);
    const total = found.length;
    const offset = args.offset ?? 0;
    const limit = Math.min(args.limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);

    const orgStatuses = await ctx.db
      .query("organizationStatuses")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();
    const statuses = new Map(orgStatuses.map((status) => [status._id, status]));

    const items = await Promise.all(
      found.slice(offset, offset + limit).map((feedback) =>
        toFeedbackItem(ctx, feedback, {
          externalUserId: args.externalUserId,
          includePrivateContext: args.includePrivateContext === true,
          organizationStatus: feedback.organizationStatusId
            ? statuses.get(feedback.organizationStatusId)
            : null,
        })
      )
    );
    return { hasMore: offset + limit < total, items, total };
  },
  returns: v.object({
    hasMore: v.boolean(),
    items: v.array(feedbackDetailValidator.omit("isSubscribed")),
    total: v.number(),
  }),
});

export async function shapeFeedbackDetail(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  viewer: FeedbackViewer
) {
  const { externalUserId } = viewer;
  const item = await toFeedbackItem(ctx, feedback, {
    ...viewer,
    organizationStatus: feedback.organizationStatusId
      ? await ctx.db.get(feedback.organizationStatusId)
      : null,
  });
  return {
    ...item,
    isSubscribed: externalUserId
      ? await isFollowing(ctx, feedback._id, { externalUserId })
      : false,
  };
}

export const getFeedbackByOrganization = internalQuery({
  args: {
    externalUserId: v.optional(v.id("externalUsers")),
    feedbackId: v.id("feedback"),
    includePrivateContext: v.optional(v.boolean()),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const includePrivateContext = args.includePrivateContext === true;
    const feedback = await ctx.db.get(args.feedbackId);
    const isVisible =
      feedback &&
      !feedback.deletedAt &&
      feedback.organizationId === args.organizationId &&
      (includePrivateContext || isFeedbackPublishable(feedback));

    if (!isVisible) {
      return null;
    }

    return await shapeFeedbackDetail(ctx, feedback, {
      externalUserId: args.externalUserId,
      includePrivateContext,
    });
  },
  returns: v.union(v.null(), feedbackDetailValidator),
});
