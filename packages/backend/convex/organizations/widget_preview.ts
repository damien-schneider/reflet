import { v } from "convex/values";
import { internal } from "../_generated/api";
import { query } from "../_generated/server";
import { isOrgMemberViewer } from "../shared/access";

const PREVIEW_REQUESTS = 20;

/**
 * What the public API answers a widget of this workspace, by path. The settings
 * page shows the real widget with it, so looking at the preview counts no visit,
 * needs no allowed domain and saves nothing.
 */
export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Record<string, string> | null> => {
    const { organizationId } = args;
    if (!(await isOrgMemberViewer(ctx, organizationId))) {
      return null;
    }
    const [board, requests, roadmap, releases] = await Promise.all([
      ctx.runQuery(internal.feedback.api_public.getOrganizationConfig, {
        organizationId,
      }),
      ctx.runQuery(
        internal.feedback.api_public_list.listFeedbackByOrganization,
        { limit: PREVIEW_REQUESTS, organizationId }
      ),
      ctx.runQuery(internal.feedback.api_public.getRoadmapByOrganization, {
        organizationId,
      }),
      ctx.runQuery(internal.feedback.api_public.getChangelogByOrganization, {
        organizationId,
      }),
    ]);
    return {
      "/api/v1/feedback": JSON.stringify(board),
      "/api/v1/feedback/changelog": JSON.stringify(releases),
      "/api/v1/feedback/list": JSON.stringify(requests),
      "/api/v1/feedback/roadmap": JSON.stringify(roadmap),
    };
  },
  returns: v.union(v.null(), v.record(v.string(), v.string())),
});
