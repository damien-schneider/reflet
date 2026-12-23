import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { isOrgAdminViewer } from "../shared/access";
import { requireRequestAdmin } from "./access/request";
import { getFeedbackCategories } from "./categories/visibility";
import { purgeFeedback } from "./cleanup";
import { teamIdsOf } from "./first_answer";
import { createPersonResolver, personValidator } from "./people/person";
import { publicationState } from "./property_values";
import { excerptOf } from "./rows/excerpt";
import { requestTag } from "./rows/links";
import { publicationValidator } from "./rows/request_card";

const DAY_MS = 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * DAY_MS;
const MAX_LISTED = 200;

const trashedRequest = v.object({
  _creationTime: v.number(),
  _id: v.id("feedback"),
  author: personValidator,
  createdAt: v.number(),
  daysRemaining: v.number(),
  deletedAt: v.number(),
  description: v.string(),
  excerpt: v.string(),
  publication: publicationValidator,
  tags: v.array(requestTag),
  title: v.string(),
  voteCount: v.number(),
});

const readTrash = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  limit: number
): Promise<Doc<"feedback">[]> =>
  ctx.db
    .query("feedback")
    .withIndex("by_org_deleted_at", (q) =>
      q.eq("organizationId", organizationId).gt("deletedAt", 0)
    )
    .order("desc")
    .take(limit);

/** The 200 requests deleted last, for admins. Everybody else gets none. */
export const listDeleted = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, { organizationId }) => {
    if (!(await isOrgAdminViewer(ctx, organizationId))) {
      return [];
    }
    const trash = await readTrash(ctx, organizationId, MAX_LISTED);
    const teamIds = await teamIdsOf(ctx, organizationId);
    const people = createPersonResolver(ctx, { isMember: true, teamIds });
    const now = Date.now();
    return await Promise.all(
      trash.map(async (feedback) => {
        const { deletedAt = now } = feedback;
        const remaining = (THIRTY_DAYS_MS - (now - deletedAt)) / DAY_MS;
        return {
          _creationTime: feedback._creationTime,
          _id: feedback._id,
          author: await people.authorOf(feedback),
          createdAt: feedback.createdAt,
          daysRemaining: Math.max(0, Math.ceil(remaining)),
          deletedAt,
          description: feedback.description,
          excerpt: excerptOf(feedback.description),
          publication: publicationState(feedback),
          tags: await getFeedbackCategories(ctx, feedback._id, true),
          title: feedback.title,
          voteCount: feedback.voteCount,
        };
      })
    );
  },
  returns: v.array(trashedRequest),
});

/**
 * Delete trashed feedback for good, without waiting for the 30-day purge.
 */
export const permanentlyDelete = mutation({
  args: { id: v.id("feedback") },
  handler: async (ctx, args) => {
    const { feedback } = await requireRequestAdmin(
      ctx,
      args.id,
      "delete requests for good"
    );
    if (!feedback.deletedAt) {
      throw new ConvexError(
        "Move the request to the trash before you delete it."
      );
    }
    await purgeFeedback(ctx, args.id);
    return null;
  },
  returns: v.null(),
});
