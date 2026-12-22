import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { query } from "../../_generated/server";
import { teamIdsOf } from "../../feedback/first_answer";
import type { PersonResolver } from "../../feedback/people/person";
import {
  createPersonResolver,
  teammateValidator,
} from "../../feedback/people/person";
import { MAX_REQUESTS_PER_RELEASE } from "../../roadmap/pending_moves";
import { requireOrgMember } from "../../shared/access";
import { releaseExcerpt } from "../release_text";
import { announcementValidator } from "../tableFields";
import { unpublishedReleases } from "./unpublished";

const EXCERPT_LENGTH = 160;
const DEFAULT_PUBLISHED = 30;
const MAX_PUBLISHED = 150;

/** `import`: rebuilt from the git history. `github`: mirrors a GitHub release. */
const releaseOrigin = v.union(
  v.literal("written"),
  v.literal("ai"),
  v.literal("github"),
  v.literal("import")
);

const releaseRow = v.object({
  announcement: v.optional(announcementValidator),
  /** Set for the minute in which publishing can still be undone. */
  announcesAt: v.optional(v.number()),
  author: v.union(teammateValidator, v.null()),
  createdAt: v.number(),
  excerpt: v.string(),
  githubPushStatus: v.optional(
    v.union(v.literal("pending"), v.literal("success"), v.literal("failed"))
  ),
  /** A rewrite, by AI or from GitHub, waits for a decision. */
  hasPendingDraft: v.boolean(),
  id: v.id("releases"),
  milestoneId: v.optional(v.id("milestones")),
  notifiedAt: v.optional(v.number()),
  origin: releaseOrigin,
  publishedAt: v.optional(v.number()),
  requestCount: v.number(),
  scheduledPublishAt: v.optional(v.number()),
  sentCount: v.optional(v.number()),
  title: v.string(),
  updatedAt: v.number(),
  version: v.optional(v.string()),
});

const originOf = async (
  ctx: QueryCtx,
  release: Doc<"releases">
): Promise<Infer<typeof releaseOrigin>> => {
  if (release.syncedFromGithub) {
    return "github";
  }
  if (release.retroactivelyGenerated) {
    return "import";
  }
  const applied = await ctx.db
    .query("releaseDrafts")
    .withIndex("by_release_status", (q) =>
      q.eq("releaseId", release._id).eq("status", "applied")
    )
    .first();
  return applied?.origin === "ai" ? "ai" : "written";
};

const rowOf = async (
  ctx: QueryCtx,
  release: Doc<"releases">,
  people: PersonResolver
): Promise<Infer<typeof releaseRow>> => {
  const links = await ctx.db
    .query("releaseFeedback")
    .withIndex("by_release", (q) => q.eq("releaseId", release._id))
    .take(MAX_REQUESTS_PER_RELEASE);
  const pendingDraft = await ctx.db
    .query("releaseDrafts")
    .withIndex("by_release_status", (q) =>
      q.eq("releaseId", release._id).eq("status", "pending")
    )
    .first();
  return {
    announcement: release.announcement,
    announcesAt: release.announcesAt,
    author: await people.teammateOf(release.authorId),
    createdAt: release.createdAt,
    excerpt: releaseExcerpt(release.description ?? "", EXCERPT_LENGTH),
    githubPushStatus: release.githubPushStatus,
    hasPendingDraft: pendingDraft !== null,
    id: release._id,
    milestoneId: release.milestoneId,
    notifiedAt: release.notifiedAt,
    origin: await originOf(ctx, release),
    publishedAt: release.publishedAt,
    requestCount: links.length,
    scheduledPublishAt: release.scheduledPublishAt,
    sentCount: release.sentCount,
    title: release.title,
    updatedAt: release.updatedAt,
    version: release.version,
  };
};

/** Members. The changelog page: rows without the notes themselves. */
export const forTeam = query({
  args: {
    organizationId: v.id("organizations"),
    /** How many published releases to return, 30 by default, 150 at most. */
    publishedLimit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const limit = Math.min(
      Math.max(args.publishedLimit ?? DEFAULT_PUBLISHED, 1),
      MAX_PUBLISHED
    );
    const unpublished = await unpublishedReleases(ctx, args.organizationId);
    const published = await ctx.db
      .query("releases")
      .withIndex("by_published", (q) =>
        q.eq("organizationId", args.organizationId).gt("publishedAt", 0)
      )
      .order("desc")
      .take(limit + 1);

    const people = createPersonResolver(ctx, {
      isMember: true,
      teamIds: await teamIdsOf(ctx, args.organizationId),
    });
    const rowsOf = (releases: Doc<"releases">[]) =>
      Promise.all(releases.map((release) => rowOf(ctx, release, people)));
    return {
      hasMorePublished: published.length > limit,
      published: await rowsOf(published.slice(0, limit)),
      unpublished: await rowsOf(unpublished),
    };
  },
  returns: v.object({
    hasMorePublished: v.boolean(),
    published: v.array(releaseRow),
    unpublished: v.array(releaseRow),
  }),
});
