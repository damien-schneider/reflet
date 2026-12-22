import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { linkedRequests } from "../changelog/announcements/linked_requests";
import { unpublishedReleases } from "../changelog/releases/unpublished";
import { orgPublicBaseUrl } from "../domains/publicUrl";
import { publicationState } from "../feedback/property_values";
import { isFeedbackPubliclyVisible } from "../feedback/public_projection";
import { requireOrgMember } from "../shared/access";

const MAX_COUNTED_REQUESTS = 3000;

const nextRelease = v.object({
  id: v.id("releases"),
  /** The most wanted request it ships. Null when it has none. */
  requestTitle: v.union(v.string(), v.null()),
  scheduledPublishAt: v.number(),
  title: v.string(),
  version: v.optional(v.string()),
});

const nextReleaseOf = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<typeof nextRelease.type | null> => {
  const [next] = await unpublishedReleases(ctx, organizationId);
  if (!next?.scheduledPublishAt) {
    return null;
  }
  const [mostWanted] = (await linkedRequests(ctx, next)).sort(
    (a, b) => b.voteCount - a.voteCount
  );
  return {
    id: next._id,
    requestTitle: mostWanted?.title ?? null,
    scheduledPublishAt: next.scheduledPublishAt,
    title: next.title,
    version: next.version,
  };
};

const isOnBoard = (request: Doc<"feedback">): boolean =>
  !(request.deletedAt || request.isMerged) &&
  publicationState(request) !== "rejected";

/** Members. The sentence under the roadmap title and the line about its public page. */
export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const organization = await ctx.db.get(args.organizationId);
    if (!organization) {
      return null;
    }
    const requests = await ctx.db
      .query("feedback")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .take(MAX_COUNTED_REQUESTS + 1);
    const onBoard = requests.slice(0, MAX_COUNTED_REQUESTS).filter(isOnBoard);
    return {
      awaitingDecision: onBoard.filter(
        ({ status }) => status === "open" || status === "under_review"
      ).length,
      isPartial: requests.length > MAX_COUNTED_REQUESTS,
      isPublic: organization.isPublic,
      next: await nextReleaseOf(ctx, args.organizationId),
      onBoard: onBoard.length,
      publicCount: onBoard.filter((request) =>
        isFeedbackPubliclyVisible(organization, request)
      ).length,
      publicUrl: organization.isPublic
        ? `${orgPublicBaseUrl(organization)}/roadmap`
        : null,
    };
  },
  returns: v.union(
    v.object({
      /** Requests that are new or under review. */
      awaitingDecision: v.number(),
      /** The numbers are a lower bound. */
      isPartial: v.boolean(),
      isPublic: v.boolean(),
      /** The next scheduled release. */
      next: v.union(nextRelease, v.null()),
      onBoard: v.number(),
      /** How many of `onBoard` anybody can see. 0 for a private workspace. */
      publicCount: v.number(),
      publicUrl: v.union(v.string(), v.null()),
    }),
    v.null()
  ),
});
