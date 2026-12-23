import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { getOrgMembership } from "../shared/membership";
import { teamIdsOf } from "./first_answer";
import { createPersonResolver } from "./people/person";
import { isFeedbackPubliclyVisible } from "./public_projection";
import { chooseRows, requestSort } from "./rows/choose_rows";
import {
  milestonesByRequest,
  similarByRequest,
  tagsByRequest,
} from "./rows/links";
import { requestRow, toRows } from "./rows/request_row";
import { votesOfViewer } from "./rows/viewer_votes";

const MAX_SCANNED = 5000;
const MAX_ROWS = 1000;

async function visibleRequests(
  ctx: QueryCtx,
  organization: Doc<"organizations">,
  isMember: boolean
): Promise<Doc<"feedback">[]> {
  const requests = await ctx.db
    .query("feedback")
    .withIndex("by_organization", (q) =>
      q.eq("organizationId", organization._id)
    )
    .order("desc")
    .take(MAX_SCANNED);
  return requests
    .reverse()
    .filter(
      (request) =>
        !(request.deletedAt || request.isMerged) &&
        (isMember || isFeedbackPubliclyVisible(organization, request))
    );
}

const columnsOf = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const columns = await ctx.db
    .query("organizationStatuses")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .collect();
  return new Map(columns.map((column) => [column._id, column]));
};

/**
 * The requests of a workspace, for the team list and the public portal. At most
 * 1,000 rows, chosen from the 5,000 newest requests.
 */
export const listByOrganization = query({
  args: {
    hideCompleted: v.optional(v.boolean()),
    limit: v.optional(v.number()),
    organizationId: v.id("organizations"),
    search: v.optional(v.string()),
    sortBy: v.optional(requestSort),
    statusIds: v.optional(v.array(v.id("organizationStatuses"))),
    tagIds: v.optional(v.array(v.id("tags"))),
  },
  handler: async (ctx, { organizationId, ...filter }) => {
    const organization = await ctx.db.get(organizationId);
    if (!organization) {
      return [];
    }
    const user = await authComponent.safeGetAuthUser(ctx);
    const isMember =
      user !== undefined &&
      (await getOrgMembership(ctx, organizationId, user._id)) !== null;
    if (!(isMember || organization.isPublic)) {
      return [];
    }

    const requests = await visibleRequests(ctx, organization, isMember);
    const tags = await tagsByRequest(ctx, organizationId, isMember);
    const rows = chooseRows(requests, filter, (feedbackId, tagIds) =>
      (tags.get(feedbackId) ?? []).some((tag) => tagIds.has(tag._id))
    ).slice(0, Math.min(filter.limit || MAX_ROWS, MAX_ROWS));

    const teamIds = await teamIdsOf(ctx, organizationId);
    return await toRows(ctx, rows, {
      columns: await columnsOf(ctx, organizationId),
      isMember,
      milestones: await milestonesByRequest(ctx, organizationId, isMember),
      people: createPersonResolver(ctx, { isMember, teamIds }),
      similar: isMember
        ? await similarByRequest(ctx, organizationId)
        : new Map(),
      tags,
      teamIds,
      votes: await votesOfViewer(ctx, user?._id, rows),
    });
  },
  returns: v.array(requestRow),
});
