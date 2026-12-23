import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { isMergeable } from "../duplicates/pairs";

const MAX_NEWEST = 200;

/** Releases and milestones carry requests people can still open. */
export const requireLinkable = (feedback: Doc<"feedback">): void => {
  if (feedback.deletedAt) {
    throw new ConvexError("This request is in the trash. Restore it first.");
  }
  if (feedback.isMerged) {
    throw new ConvexError(
      "This request was merged into another one. Add that one instead."
    );
  }
};

/** What somebody picks requests for: one milestone, or any release. */
export const linkTarget = v.union(v.id("milestones"), v.literal("release"));
type LinkTarget = typeof linkTarget.type;

/** A milestone holds a request once. A request ships in one release only. */
const isTaken = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  target: LinkTarget
): Promise<boolean> => {
  const link =
    target === "release"
      ? await ctx.db
          .query("releaseFeedback")
          .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
          .first()
      : await ctx.db
          .query("milestoneFeedback")
          .withIndex("by_milestone_feedback", (q) =>
            q.eq("milestoneId", target).eq("feedbackId", feedbackId)
          )
          .first();
  return link !== null;
};

/** The first requests of a list that can still be linked, in its order. */
export const stillLinkable = async (
  ctx: QueryCtx,
  requests: readonly Doc<"feedback">[],
  { limit, target }: { limit: number; target: LinkTarget }
): Promise<Doc<"feedback">[]> => {
  const open: Doc<"feedback">[] = [];
  for (const request of requests) {
    if (open.length === limit) {
      break;
    }
    if (isMergeable(request) && !(await isTaken(ctx, request._id, target))) {
      open.push(request);
    }
  }
  return open;
};

export const newestRequests = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"feedback">[]> =>
  ctx.db
    .query("feedback")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .order("desc")
    .take(MAX_NEWEST);
