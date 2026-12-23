import type { HttpRouter } from "convex/server";
import { internal } from "../_generated/api";
import { COMPLEXITIES, PRIORITIES } from "../admin_api/feedback";
import { publicationStateValidator } from "../feedback/publication";
import { FEEDBACK_STATUS_VALUES } from "../shared/validators";
import { adminPost } from "./api_route";
import type { ApiEndpoint } from "./endpoint";
import { registerEndpoints } from "./endpoint";
import { num, optionalChoice, requireChoice, requireStr, str } from "./fields";
import { bodyId, optionalBodyId, tagIds } from "./record_ids";

const PUBLICATION_STATES = publicationStateValidator.members.map(
  (member) => member.value
);

const FEEDBACK_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.updateFeedback, {
        description: str(body.description),
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
        title: str(body.title),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.deleteFeedback, {
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/delete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.restoreFeedback, {
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/restore",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.assignFeedback, {
        assigneeId: str(body.assigneeId),
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/assign",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.setFeedbackStatus, {
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
        status: optionalChoice(body.status, "status", FEEDBACK_STATUS_VALUES),
        statusId: await optionalBodyId(ctx, body, "statusId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/set-status",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const state = requireChoice(body.state, "state", PUBLICATION_STATES);
      return await ctx.runMutation(
        internal.admin_api.feedback.setFeedbackPublication,
        {
          feedbackId: await bodyId(ctx, body, "feedbackId"),
          organizationId,
          state,
        }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/feedback/publication",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.updateFeedbackTags, {
        addTagIds: await tagIds(ctx, body, "addTagIds"),
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
        removeTagIds: await tagIds(ctx, body, "removeTagIds"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/update-tags",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.updateFeedbackAnalysis, {
        complexity: optionalChoice(body.complexity, "complexity", COMPLEXITIES),
        deadline: num(body.deadline),
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
        priority: optionalChoice(body.priority, "priority", PRIORITIES),
        timeEstimate: str(body.timeEstimate),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/update-analysis",
  },
];

const COMMENT_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.comments.createComment, {
        agentName: str(body.agentName),
        body: requireStr(body.body, "body"),
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
        parentId: await optionalBodyId(ctx, body, "parentId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/comment/create",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.updateComment, {
        body: requireStr(body.body, "body"),
        commentId: await bodyId(ctx, body, "commentId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/comment/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.deleteComment, {
        commentId: await bodyId(ctx, body, "commentId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/comment/delete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.markCommentOfficial, {
        commentId: await bodyId(ctx, body, "commentId"),
        isOfficial: body.isOfficial === true,
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/comment/mark-official",
  },
];

export function registerAdminFeedbackRoutes(http: HttpRouter): void {
  registerEndpoints(http, [...FEEDBACK_ENDPOINTS, ...COMMENT_ENDPOINTS]);
}
