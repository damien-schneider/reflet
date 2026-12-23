import { v } from "convex/values";
import { query } from "../../_generated/server";
import { teamIdsOf } from "../../feedback/first_answer";
import { createPersonResolver } from "../../feedback/people/person";
import { isOrgMemberViewer } from "../../shared/access";
import { feedbackStatus } from "../../shared/validators";
import { linkedRequests } from "../announcements/linked_requests";

const writtenForRow = v.object({
  id: v.id("feedback"),
  /** Team-only: its voters are not told and the public page leaves it out. */
  isInternal: v.boolean(),
  organizationStatusId: v.optional(v.id("organizationStatuses")),
  /** Null for a visitor who left no name. */
  requesterName: v.union(v.string(), v.null()),
  semanticStatus: feedbackStatus,
  title: v.string(),
  voteCount: v.number(),
});

/** Members; null for anybody else. The requests a release was written for. */
export const forRelease = query({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!(release && (await isOrgMemberViewer(ctx, release.organizationId)))) {
      return null;
    }
    const people = createPersonResolver(ctx, {
      isMember: true,
      teamIds: await teamIdsOf(ctx, release.organizationId),
    });
    const requests = await linkedRequests(ctx, release);
    return await Promise.all(
      requests.map(async (request) => ({
        id: request._id,
        isInternal: request.isInternal === true,
        organizationStatusId: request.organizationStatusId,
        requesterName: (await people.authorOf(request)).name,
        semanticStatus: request.status,
        title: request.title,
        voteCount: request.voteCount,
      }))
    );
  },
  returns: v.union(v.array(writtenForRow), v.null()),
});
