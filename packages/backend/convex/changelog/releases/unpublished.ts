import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

const MAX_UNPUBLISHED = 150;

/** Scheduled first, soonest on top; then drafts, last touched on top. */
const byNextUp = (a: Doc<"releases">, b: Doc<"releases">): number =>
  (a.scheduledPublishAt ?? Number.MAX_SAFE_INTEGER) -
    (b.scheduledPublishAt ?? Number.MAX_SAFE_INTEGER) ||
  b.updatedAt - a.updatedAt;

export const unpublishedReleases = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"releases">[]> => {
  const releases = await ctx.db
    .query("releases")
    .withIndex("by_published", (q) =>
      q.eq("organizationId", organizationId).eq("publishedAt", undefined)
    )
    .order("desc")
    .take(MAX_UNPUBLISHED);
  return releases.sort(byNextUp);
};
