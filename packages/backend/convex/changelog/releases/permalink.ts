import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { query } from "../../_generated/server";
import { isFeedbackPublishable } from "../../feedback/property_values";
import { isOrgMemberViewer } from "../../shared/access";
import { feedbackStatus } from "../../shared/validators";
import { linkedRequests } from "../announcements/linked_requests";

const MAX_SAME_VERSION = 5;

const neighbour = v.object({
  id: v.id("releases"),
  publishedAt: v.optional(v.number()),
  title: v.string(),
  version: v.optional(v.string()),
});

const publishedRelease = v.object({
  description: v.string(),
  githubHtmlUrl: v.optional(v.string()),
  id: v.id("releases"),
  /** The release published after this one. */
  next: v.union(neighbour, v.null()),
  /** The release published before this one. */
  previous: v.union(neighbour, v.null()),
  publishedAt: v.number(),
  /** Only requests anybody can open. */
  requests: v.array(
    v.object({
      id: v.id("feedback"),
      status: feedbackStatus,
      title: v.string(),
      voteCount: v.number(),
    })
  ),
  title: v.string(),
  version: v.optional(v.string()),
});

const findPublished = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  idOrVersion: string
): Promise<Doc<"releases"> | null> => {
  const id = ctx.db.normalizeId("releases", idOrVersion);
  const byId = id && (await ctx.db.get(id));
  if (byId) {
    const isOwn = byId.organizationId === organizationId;
    return isOwn && byId.publishedAt ? byId : null;
  }
  const sameVersion = await ctx.db
    .query("releases")
    .withIndex("by_org_version", (q) =>
      q.eq("organizationId", organizationId).eq("version", idOrVersion)
    )
    .take(MAX_SAME_VERSION);
  return sameVersion.find((release) => release.publishedAt) ?? null;
};

const neighboursOf = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  publishedAt: number
): Promise<{
  next: Doc<"releases"> | null;
  previous: Doc<"releases"> | null;
}> => ({
  next: await ctx.db
    .query("releases")
    .withIndex("by_published", (q) =>
      q.eq("organizationId", organizationId).gt("publishedAt", publishedAt)
    )
    .first(),
  previous: await ctx.db
    .query("releases")
    .withIndex("by_published", (q) =>
      q
        .eq("organizationId", organizationId)
        .gt("publishedAt", 0)
        .lt("publishedAt", publishedAt)
    )
    .order("desc")
    .first(),
});

const neighbourRow = (
  release: Doc<"releases"> | null
): typeof neighbour.type | null =>
  release && {
    id: release._id,
    publishedAt: release.publishedAt,
    title: release.title,
    version: release.version,
  };

/**
 * Anybody who may read the changelog. One published release, for its own page.
 * `release` is an id or a version such as "v1.4.0". Null for a draft, a private
 * workspace or an unknown release: show "not found" for all three.
 */
export const getPublished = query({
  args: { organizationId: v.id("organizations"), release: v.string() },
  handler: async (ctx, args) => {
    const organization = await ctx.db.get(args.organizationId);
    const mayRead =
      organization?.isPublic ||
      (await isOrgMemberViewer(ctx, args.organizationId));
    if (!(organization && mayRead)) {
      return null;
    }
    const release = await findPublished(ctx, organization._id, args.release);
    if (!release?.publishedAt) {
      return null;
    }
    const { next, previous } = await neighboursOf(
      ctx,
      organization._id,
      release.publishedAt
    );
    const requests = await linkedRequests(ctx, release);
    return {
      description: release.description ?? "",
      githubHtmlUrl: release.githubHtmlUrl,
      id: release._id,
      next: neighbourRow(next),
      previous: neighbourRow(previous),
      publishedAt: release.publishedAt,
      requests: requests
        .filter((request) => isFeedbackPublishable(request))
        .map((request) => ({
          id: request._id,
          status: request.status,
          title: request.title,
          voteCount: request.voteCount,
        })),
      title: release.title,
      version: release.version,
    };
  },
  returns: v.union(publishedRelease, v.null()),
});
