import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalQuery } from "../_generated/server";
import {
  categoryVisibleToViewer,
  getFeedbackCategories,
} from "./categories/visibility";
import { toPagePathPattern } from "./page_path";
import { isFeedbackPublishable, publicationState } from "./property_values";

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

interface PublicAuthor {
  avatar: string | undefined;
  email: string | undefined;
  isExternal: boolean;
  name: string | undefined;
}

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
): Promise<PublicAuthor | null> {
  if (!externalUserId) {
    return null;
  }
  const extUser = await ctx.db.get(externalUserId);
  if (!extUser) {
    return null;
  }
  return {
    avatar: extUser.avatar,
    email: includePrivateContext ? extUser.email : undefined,
    isExternal: true,
    name: extUser.name,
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
  const vote = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_feedback_external_user", (q) =>
      q.eq("feedbackId", feedbackId).eq("externalUserId", externalUserId)
    )
    .unique();
  return vote !== null;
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
  const matches = await Promise.all(
    items.map(async (f) => {
      const tags = await ctx.db
        .query("feedbackTags")
        .withIndex("by_feedback", (q) => q.eq("feedbackId", f._id))
        .collect();
      return tags.some((t) => t.tagId === options.tagId) ? f : null;
    })
  );
  return matches.filter((f): f is Doc<"feedback"> => f !== null);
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

export const listFeedbackByOrganization = internalQuery({
  args: {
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
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return { hasMore: false, items: [], total: 0 };
    }

    const includePrivateContext = args.includePrivateContext === true;
    const all = await ctx.db
      .query("feedback")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    let feedbackItems = all.filter(
      (f) =>
        (includePrivateContext || isFeedbackPublishable(f)) &&
        !f.deletedAt &&
        !f.isMerged
    );

    if (args.pagePath) {
      feedbackItems = filterByPagePath(feedbackItems, args.pagePath);
    }

    if (args.statusId) {
      feedbackItems = feedbackItems.filter(
        (f) => f.organizationStatusId === args.statusId
      );
    }

    if (args.status) {
      feedbackItems = feedbackItems.filter((f) => f.status === args.status);
    }

    if (args.tagId) {
      feedbackItems = await filterByTag(ctx, feedbackItems, {
        isMember: includePrivateContext,
        tagId: args.tagId,
      });
    }

    if (args.search) {
      const searchLower = args.search.toLowerCase();
      feedbackItems = feedbackItems.filter(
        (f) =>
          f.title.toLowerCase().includes(searchLower) ||
          f.description.toLowerCase().includes(searchLower)
      );
    }

    sortFeedback(feedbackItems, args.sortBy ?? "votes");

    const total = feedbackItems.length;
    const offset = args.offset ?? 0;
    const limit = Math.min(args.limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const page = feedbackItems.slice(offset, offset + limit);

    const orgStatuses = await ctx.db
      .query("organizationStatuses")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();
    const statusMap = new Map(orgStatuses.map((s) => [s._id, s]));

    const items = await Promise.all(
      page.map(async (f) => {
        const orgStatus = f.organizationStatusId
          ? statusMap.get(f.organizationStatusId)
          : null;

        return {
          ...(includePrivateContext ? privateFeedbackFields(f) : {}),
          author: await loadAuthor(
            ctx,
            f.externalUserId,
            includePrivateContext
          ),
          commentCount: f.commentCount,
          completedAt: f.completedAt,
          createdAt: f.createdAt,
          description: f.description,
          hasVoted: await hasVotedOn(ctx, f._id, args.externalUserId),
          id: f._id,
          isPinned: f.isPinned,
          organizationStatus: orgStatus
            ? {
                color: orgStatus.color,
                id: orgStatus._id,
                name: orgStatus.name,
              }
            : null,
          status: f.status,
          tags: await loadTags(ctx, f._id, includePrivateContext),
          title: f.title,
          updatedAt: f.updatedAt,
          voteCount: f.voteCount,
        };
      })
    );

    return { hasMore: offset + limit < total, items, total };
  },
});

export async function shapeFeedbackDetail(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  options: {
    externalUserId?: Id<"externalUsers">;
    includePrivateContext: boolean;
  }
) {
  let organizationStatus: {
    color: string;
    id: Id<"organizationStatuses">;
    name: string;
  } | null = null;
  if (feedback.organizationStatusId) {
    const status = await ctx.db.get(feedback.organizationStatusId);
    if (status) {
      organizationStatus = {
        color: status.color,
        id: status._id,
        name: status.name,
      };
    }
  }

  let isSubscribed = false;
  if (options.externalUserId) {
    const subscription = await ctx.db
      .query("feedbackSubscriptions")
      .withIndex("by_feedback_external_user", (q) =>
        q
          .eq("feedbackId", feedback._id)
          .eq("externalUserId", options.externalUserId)
      )
      .unique();
    isSubscribed = subscription !== null;
  }

  return {
    ...(options.includePrivateContext ? privateFeedbackFields(feedback) : {}),
    author: await loadAuthor(
      ctx,
      feedback.externalUserId,
      options.includePrivateContext
    ),
    commentCount: feedback.commentCount,
    completedAt: feedback.completedAt,
    createdAt: feedback.createdAt,
    description: feedback.description,
    hasVoted: await hasVotedOn(ctx, feedback._id, options.externalUserId),
    id: feedback._id,
    isPinned: feedback.isPinned,
    isSubscribed,
    organizationStatus,
    status: feedback.status,
    tags: await loadTags(ctx, feedback._id, options.includePrivateContext),
    title: feedback.title,
    updatedAt: feedback.updatedAt,
    voteCount: feedback.voteCount,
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
});
