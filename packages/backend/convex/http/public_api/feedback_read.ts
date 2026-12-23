import type { HttpRouter } from "convex/server";
import { internal } from "../../_generated/api";
import type { ApiEndpoint } from "../endpoint";
import { registerEndpoints } from "../endpoint";
import { optionalId, requireId } from "../record_ids";
import { errorResponse, jsonResponse } from "../responses";
import { checkOrganizationAccess, parseEnumParam, parseIntParam } from "./auth";
import type { PublicHandler } from "./route";
import { publicApiRoute } from "./route";
import {
  COMMENTS_SORT_OPTIONS,
  FEEDBACK_SORT_OPTIONS,
  FEEDBACK_STATUSES,
} from "./schemas";

/** A public key reads a board only while the workspace shows it. */
const boardRoute = (handler: PublicHandler) =>
  publicApiRoute(async (args) => {
    const { auth, ctx } = args;
    const access = await checkOrganizationAccess(
      ctx,
      auth.organizationId,
      auth.hasPrivateAccess
    );
    return access.allowed ? await handler(args) : access.response;
  });

const FEEDBACK_READ_ENDPOINTS: ApiEndpoint[] = [
  // GET /api/v1/feedback - Get organization config
  {
    handler: boardRoute(async ({ auth, ctx }) => {
      const config = await ctx.runQuery(
        internal.feedback.api_public.getOrganizationConfig,
        { organizationId: auth.organizationId }
      );

      if (!config) {
        return errorResponse("Workspace not found", 404);
      }

      return jsonResponse(config);
    }),
    method: "GET",
    path: "/api/v1/feedback",
  },
  // GET /api/v1/feedback/list - List feedback items
  {
    handler: boardRoute(async ({ auth, ctx, url }) => {
      const result = await ctx.runQuery(
        internal.feedback.api_public_list.listFeedbackByOrganization,
        {
          externalUserId: auth.externalUserId,
          includePrivateContext: auth.hasPrivateAccess,
          limit: parseIntParam(url.searchParams.get("limit")),
          offset: parseIntParam(url.searchParams.get("offset")),
          organizationId: auth.organizationId,
          pagePath: url.searchParams.get("pagePath") ?? undefined,
          search: url.searchParams.get("search") ?? undefined,
          sortBy: parseEnumParam(
            url.searchParams.get("sortBy"),
            FEEDBACK_SORT_OPTIONS
          ),
          status: parseEnumParam(
            url.searchParams.get("status"),
            FEEDBACK_STATUSES
          ),
          statusId: await optionalId(ctx, "organizationStatuses", {
            name: "statusId",
            value: url.searchParams.get("statusId"),
          }),
          tagId: await optionalId(ctx, "tags", {
            name: "tagId",
            value: url.searchParams.get("tagId"),
          }),
        }
      );

      return jsonResponse(result);
    }),
    method: "GET",
    path: "/api/v1/feedback/list",
  },
  // GET /api/v1/feedback/item - Get single feedback item
  {
    handler: boardRoute(async ({ auth, ctx, url }) => {
      const feedbackIdParam = url.searchParams.get("id");
      if (!feedbackIdParam) {
        return errorResponse("Missing feedback ID", 400);
      }

      const result = await ctx.runQuery(
        internal.feedback.api_public_list.getFeedbackByOrganization,
        {
          externalUserId: auth.externalUserId,
          feedbackId: await requireId(ctx, "feedback", {
            name: "id",
            value: feedbackIdParam,
          }),
          includePrivateContext: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
        }
      );

      if (!result) {
        return errorResponse("Feedback not found", 404);
      }

      return jsonResponse(result);
    }),
    method: "GET",
    path: "/api/v1/feedback/item",
  },
  // GET /api/v1/feedback/similar - Search for similar feedback ("Did you mean?")
  {
    handler: boardRoute(async ({ auth, ctx, url }) => {
      const title = url.searchParams.get("title");
      if (!title || title.length < 3) {
        return jsonResponse([]);
      }

      const results = await ctx.runQuery(
        internal.feedback.api_public.searchSimilarFeedback,
        { organizationId: auth.organizationId, title }
      );

      return jsonResponse(results);
    }),
    method: "GET",
    path: "/api/v1/feedback/similar",
  },
  // GET /api/v1/feedback/comments - List comments for feedback
  {
    handler: boardRoute(async ({ auth, ctx, url }) => {
      const feedbackIdParam = url.searchParams.get("feedbackId");
      if (!feedbackIdParam) {
        return errorResponse("Feedback ID is required", 400);
      }

      const result = await ctx.runQuery(
        internal.feedback.api_public.listCommentsByOrganization,
        {
          feedbackId: await requireId(ctx, "feedback", {
            name: "feedbackId",
            value: feedbackIdParam,
          }),
          includePrivateContext: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
          sortBy: parseEnumParam(
            url.searchParams.get("sortBy"),
            COMMENTS_SORT_OPTIONS
          ),
        }
      );

      return jsonResponse(result);
    }),
    method: "GET",
    path: "/api/v1/feedback/comments",
  },
  // GET /api/v1/feedback/roadmap - Get roadmap data
  {
    handler: boardRoute(async ({ auth, ctx }) => {
      const result = await ctx.runQuery(
        internal.feedback.api_public.getRoadmapByOrganization,
        { organizationId: auth.organizationId }
      );

      if (!result) {
        return errorResponse("Roadmap not found", 404);
      }

      return jsonResponse(result);
    }),
    method: "GET",
    path: "/api/v1/feedback/roadmap",
  },
  // GET /api/v1/feedback/changelog - Get changelog/releases
  {
    handler: boardRoute(async ({ auth, ctx, url }) => {
      const result = await ctx.runQuery(
        internal.feedback.api_public.getChangelogByOrganization,
        {
          limit: parseIntParam(url.searchParams.get("limit")),
          organizationId: auth.organizationId,
        }
      );

      return jsonResponse(result);
    }),
    method: "GET",
    path: "/api/v1/feedback/changelog",
  },
];

export function registerFeedbackReadRoutes(http: HttpRouter): void {
  registerEndpoints(http, FEEDBACK_READ_ENDPOINTS);
}
