import type { HttpRouter } from "convex/server";
import { internal } from "../_generated/api";
import { COMPLEXITIES, PRIORITIES } from "../admin_api/feedback";
import { publicationStateValidator } from "../feedback/publication";
import { FEEDBACK_STATUS_VALUES } from "../shared/validators";
import type { ApiEndpoint } from "./endpoint";
import { registerEndpoints } from "./endpoint";
import {
  adminPost,
  num,
  optionalChoice,
  optionalId,
  parseId,
  requireChoice,
  requireStr,
  str,
  strArr,
} from "./helpers";

const PUBLICATION_STATES = publicationStateValidator.members.map(
  (member) => member.value
);

const FEEDBACK_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.updateFeedback, {
        description: str(body.description),
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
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
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/delete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.restoreFeedback, {
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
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
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/assign",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.setFeedbackStatus, {
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
        organizationId,
        status: optionalChoice(body.status, "status", FEEDBACK_STATUS_VALUES),
        statusId: optionalId<"organizationStatuses">(body.statusId),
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
          feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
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
        addTagIds: strArr(body.addTagIds)?.map((id) =>
          parseId<"tags">(id, "addTagIds")
        ),
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
        organizationId,
        removeTagIds: strArr(body.removeTagIds)?.map((id) =>
          parseId<"tags">(id, "removeTagIds")
        ),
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
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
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
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
        organizationId,
        parentId: optionalId<"comments">(body.parentId),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/comment/create",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.updateComment, {
        body: requireStr(body.body, "body"),
        commentId: parseId<"comments">(str(body.commentId), "commentId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/comment/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.deleteComment, {
        commentId: parseId<"comments">(str(body.commentId), "commentId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/comment/delete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.feedback.markCommentOfficial, {
        commentId: parseId<"comments">(str(body.commentId), "commentId"),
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
