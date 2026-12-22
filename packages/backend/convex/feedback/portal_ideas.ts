import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { MAX_STAGES } from "../organizations/status_definitions";
import { isOrgMemberViewer } from "../shared/access";
import { categoryVisibleToViewer } from "./categories/visibility";
import { isFeedbackPublishable } from "./property_values";

/** Boards above this show their most relevant ideas, and their total is "at least". */
export const MAX_IDEAS_READ = 1000;
const MAX_FILTER_TAGS = 10;
const MAX_SIMILAR_CANDIDATES = 30;
const MAX_SIMILAR_IDEAS = 5;
const MIN_SIMILAR_TITLE_LENGTH = 3;
const MAX_SEARCH_WORDS = 16;
const WORDS = /\S+/g;

const DAY_MS = 24 * 60 * 60 * 1000;
const TRENDING_HEAD_START_DAYS = 2;
const TRENDING_DECAY = 1.5;

export type IdeaSort = "new" | "top" | "trending";
type Feedback = Doc<"feedback">;

/** The published board, for anybody if it is public and for members if it is not. */
export const readablePortal = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizations"> | null> => {
  const org = await ctx.db.get(organizationId);
  const isReadable =
    org?.isPublic || (org && (await isOrgMemberViewer(ctx, organizationId)));
  return isReadable ? org : null;
};

/** What the portal lists. Members find drafts and internal requests on the dashboard. */
export const isPortalIdea = (feedback: Feedback): boolean =>
  isFeedbackPublishable(feedback) && !feedback.isMerged;

export const readStages = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizationStatuses">[]> =>
  await ctx.db
    .query("organizationStatuses")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_STAGES);

const readApproved = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  sort: IdeaSort
): Promise<Feedback[]> => {
  const feedback = ctx.db.query("feedback");
  const inOrder =
    sort === "top"
      ? feedback.withIndex("by_org_approved_votes", (q) =>
          q.eq("organizationId", organizationId).eq("isApproved", true)
        )
      : feedback.withIndex("by_org_approved", (q) =>
          q.eq("organizationId", organizationId).eq("isApproved", true)
        );
  return await inOrder.order("desc").take(MAX_IDEAS_READ);
};

/** Votes and replies count for less as an idea ages, so last week's can lead. */
const trendingScore = (feedback: Feedback, now: number): number => {
  const ageDays = (now - feedback.createdAt) / DAY_MS;
  return (
    (feedback.voteCount + feedback.commentCount) /
    (ageDays + TRENDING_HEAD_START_DAYS) ** TRENDING_DECAY
  );
};

const sortValue = (
  feedback: Feedback,
  { now, sort }: { now: number; sort: IdeaSort }
): number => {
  if (sort === "trending") {
    return trendingScore(feedback, now);
  }
  return sort === "top" ? feedback.voteCount : feedback.createdAt;
};

const sortIdeas = (ideas: Feedback[], sort: IdeaSort): Feedback[] => {
  const order = { now: Date.now(), sort };
  return ideas.sort(
    (a, b) =>
      Number(b.isPinned) - Number(a.isPinned) ||
      sortValue(b, order) - sortValue(a, order) ||
      b.createdAt - a.createdAt
  );
};

/** The ideas with one of these public categories. Private ones can't be probed. */
const readTagged = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  tagIds: Id<"tags">[]
): Promise<ReadonlySet<Id<"feedback">>> => {
  const links = await Promise.all(
    tagIds.slice(0, MAX_FILTER_TAGS).map(async (tagId) => {
      const tag = await ctx.db.get(tagId);
      return tag?.organizationId === organizationId &&
        categoryVisibleToViewer(tag, false)
        ? await ctx.db
            .query("feedbackTags")
            .withIndex("by_tag", (q) => q.eq("tagId", tagId))
            .order("desc")
            .take(MAX_IDEAS_READ)
        : [];
    })
  );
  return new Set(links.flat().map((link) => link.feedbackId));
};

const searchWords = (text: string): string[] =>
  (text.toLowerCase().match(WORDS) ?? []).slice(0, MAX_SEARCH_WORDS);

const matchesWords = (feedback: Feedback, words: string[]): boolean => {
  const text = `${feedback.title} ${feedback.description}`.toLowerCase();
  return words.every((word) => text.includes(word));
};

export interface IdeaFilters {
  search?: string;
  sort: IdeaSort;
  statusIds?: Id<"organizationStatuses">[];
  tagIds?: Id<"tags">[];
}

export const findIdeas = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  filters: IdeaFilters
): Promise<{ ideas: Feedback[]; isTotalExact: boolean }> => {
  const [approved, tagged] = await Promise.all([
    readApproved(ctx, organizationId, filters.sort),
    filters.tagIds?.length
      ? readTagged(ctx, organizationId, filters.tagIds)
      : null,
  ]);
  const stages = new Set(filters.statusIds);
  const words = searchWords(filters.search ?? "");
  const ideas = approved.filter(
    (feedback) =>
      isPortalIdea(feedback) &&
      (!tagged || tagged.has(feedback._id)) &&
      (stages.size === 0 ||
        (feedback.organizationStatusId !== undefined &&
          stages.has(feedback.organizationStatusId))) &&
      matchesWords(feedback, words)
  );
  return {
    ideas: sortIdeas(ideas, filters.sort),
    isTotalExact: approved.length < MAX_IDEAS_READ,
  };
};

/** Sharing "the" or "for" doesn't make two ideas alike. */
const MIN_TELLING_WORD_LENGTH = 4;

const sharesTellingWord = (title: string, words: string[]): boolean => {
  const telling = words.filter(
    (word) => word.length >= MIN_TELLING_WORD_LENGTH
  );
  const theirs = searchWords(title);
  return (
    telling.length === 0 ||
    telling.some((word) => theirs.some((other) => other.startsWith(word)))
  );
};

/** Published ideas that say something close to a title somebody is typing. */
export const findSimilarIdeas = async (
  ctx: QueryCtx,
  org: Doc<"organizations"> | null,
  title: string
): Promise<Feedback[]> => {
  const words = searchWords(title);
  if (!org?.isPublic || words.join("").length < MIN_SIMILAR_TITLE_LENGTH) {
    return [];
  }
  const candidates = await ctx.db
    .query("feedback")
    .withSearchIndex("search_title", (q) =>
      q.search("title", words.join(" ")).eq("organizationId", org._id)
    )
    .take(MAX_SIMILAR_CANDIDATES);
  return candidates
    .filter(
      (feedback) =>
        isPortalIdea(feedback) && sharesTellingWord(feedback.title, words)
    )
    .slice(0, MAX_SIMILAR_IDEAS);
};
