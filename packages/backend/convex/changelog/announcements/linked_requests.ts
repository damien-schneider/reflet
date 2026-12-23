import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { MAX_REQUESTS_PER_RELEASE } from "../../roadmap/pending_moves";

/** The request a link stands for today: merging moved its votes to another one. */
const currentRequest = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Doc<"feedback"> | null> => {
  const linked = await ctx.db.get(feedbackId);
  const request = linked?.mergedIntoId
    ? await ctx.db.get(linked.mergedIntoId)
    : linked;
  return request && !(request.deletedAt || request.isMerged) ? request : null;
};

/** The requests a release was written for, each once. */
export const linkedRequests = async (
  ctx: QueryCtx,
  release: Doc<"releases">
): Promise<Doc<"feedback">[]> => {
  const links = await ctx.db
    .query("releaseFeedback")
    .withIndex("by_release", (q) => q.eq("releaseId", release._id))
    .take(MAX_REQUESTS_PER_RELEASE);
  const requests = new Map<Id<"feedback">, Doc<"feedback">>();
  for (const link of links) {
    const request = await currentRequest(ctx, link.feedbackId);
    if (request?.organizationId === release.organizationId) {
      requests.set(request._id, request);
    }
  }
  return [...requests.values()];
};

/** Team-only requests stay inside the team, so a release never tells about them. */
export const isAnnounced = (request: Doc<"feedback">): boolean =>
  !request.isInternal;

export const announcedRequestIds = async (
  ctx: QueryCtx,
  release: Doc<"releases">
): Promise<Id<"feedback">[]> =>
  (await linkedRequests(ctx, release))
    .filter(isAnnounced)
    .map((request) => request._id);
