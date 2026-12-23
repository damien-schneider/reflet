import type { HttpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import {
  adminCreateSurveySchema,
  adminUpdateSurveySchema,
  describeIssue,
} from "./admin_survey_schemas";
import { adminGet, adminPost } from "./api_route";
import type { ApiEndpoint } from "./endpoint";
import { registerEndpoints } from "./endpoint";
import { optionalInt, str } from "./fields";
import { parseEnumParam } from "./public_api/auth";
import { bodyId, requireId } from "./record_ids";

const SURVEY_STATUSES = ["draft", "active", "paused", "closed"] as const;
const RESPONSE_STATUSES = ["in_progress", "completed", "abandoned"] as const;

const surveyIdOf = (ctx: ActionCtx, url: URL): Promise<Id<"surveys">> =>
  requireId(ctx, "surveys", { name: "id", value: url.searchParams.get("id") });

const SURVEY_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }, url) =>
      ctx.runQuery(internal.admin_api.survey.listSurveys, {
        organizationId,
        status: parseEnumParam(url.searchParams.get("status"), SURVEY_STATUSES),
      })
    ),
    method: "GET",
    path: "/api/v1/admin/surveys",
  },
  {
    handler: adminGet(async (ctx, { organizationId }, url) =>
      ctx.runQuery(internal.admin_api.survey.getSurvey, {
        organizationId,
        surveyId: await surveyIdOf(ctx, url),
      })
    ),
    method: "GET",
    path: "/api/v1/admin/survey",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const parsed = adminCreateSurveySchema.safeParse(body);
      if (!parsed.success) {
        throw new ConvexError(describeIssue(parsed.error));
      }
      return await ctx.runMutation(internal.admin_api.survey.createSurvey, {
        ...parsed.data,
        organizationId,
      });
    }),
    method: "POST",
    path: "/api/v1/admin/survey/create",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const status = parseEnumParam(str(body.status) ?? null, SURVEY_STATUSES);
      if (!status) {
        throw new ConvexError(
          `Invalid status: use one of ${SURVEY_STATUSES.join(", ")}`
        );
      }
      return await ctx.runMutation(
        internal.admin_api.survey.updateSurveyStatus,
        {
          organizationId,
          status,
          surveyId: await bodyId(ctx, body, "surveyId"),
        }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/survey/update-status",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.survey_lifecycle.deleteSurvey, {
        organizationId,
        surveyId: await bodyId(ctx, body, "surveyId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/survey/delete",
  },
  {
    handler: adminGet(async (ctx, { organizationId }, url) =>
      ctx.runQuery(internal.admin_api.survey_results.getAnalytics, {
        organizationId,
        surveyId: await surveyIdOf(ctx, url),
      })
    ),
    method: "GET",
    path: "/api/v1/admin/survey/analytics",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.survey_lifecycle.duplicateSurvey, {
        organizationId,
        surveyId: await bodyId(ctx, body, "surveyId"),
        title: str(body.title),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/survey/duplicate",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const parsed = adminUpdateSurveySchema.safeParse(body);
      if (!parsed.success) {
        throw new ConvexError(describeIssue(parsed.error));
      }
      const { surveyId, ...settings } = parsed.data;
      return await ctx.runMutation(internal.admin_api.survey.updateSurvey, {
        ...settings,
        organizationId,
        surveyId: await bodyId(ctx, { surveyId }, "surveyId"),
      });
    }),
    method: "POST",
    path: "/api/v1/admin/survey/update",
  },
  {
    handler: adminGet(async (ctx, { organizationId }, url) =>
      ctx.runQuery(internal.admin_api.survey_results.listResponses, {
        cursor: url.searchParams.get("cursor"),
        limit: optionalInt(url.searchParams.get("limit"), "limit", 1),
        organizationId,
        status: parseEnumParam(
          url.searchParams.get("status"),
          RESPONSE_STATUSES
        ),
        surveyId: await surveyIdOf(ctx, url),
      })
    ),
    method: "GET",
    path: "/api/v1/admin/survey/responses",
  },
];

export function registerAdminSurveyRoutes(http: HttpRouter): void {
  registerEndpoints(http, SURVEY_ENDPOINTS);
}
