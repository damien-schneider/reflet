import {
  displayOf,
  endingsOf,
  sortByOrder,
  takesAnswer,
} from "@reflet/survey-core";
import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireOrgMember } from "../shared/access";
import { cappedCountValidator } from "../shared/capped_count";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { completedSoFar } from "./lib/completed_count";
import { startOfPeriod, surveyPeriodValidator } from "./lib/insights/periods";
import {
  EXPORT_READ_LIMITS,
  loadRecentResponses,
} from "./lib/insights/recent_responses";
import {
  listAnswerRows,
  loadResponseDetail,
  questionAnswerValidator,
  responseDetailValidator,
} from "./lib/insights/response_detail";
import {
  exportRowValidator,
  listResponseRows,
  loadExternalUsers,
  loadSurveyQuestions,
  responseRowValidator,
  toExportRow,
} from "./lib/insights/response_rows";
import { countLast7Days } from "./lib/insights/response_volume";
import {
  flowTargetValidator,
  logicRuleValidator,
  questionConfigValidator,
  questionTypeValidator,
  responseStatusValidator,
  surveyDisplayValidator,
  surveyEndingValidator,
  surveyStatusValidator,
  triggerConfigValidator,
  triggerTypeValidator,
} from "./tableFields";

const MAX_SURVEYS_LISTED = 200;
const MAX_WEEK_COUNT_LISTED = 99;

const loadSurveyForMember = async (ctx: QueryCtx, surveyId: Id<"surveys">) => {
  const survey = await ctx.db.get(surveyId);
  if (!survey) {
    throw new Error("Survey not found");
  }
  await requireOrgMember(ctx, survey.organizationId);
  return survey;
};

export const list = query({
  args: {
    organizationId: v.id("organizations"),
    status: v.optional(surveyStatusValidator),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const { status } = args;
    const surveysQuery = status
      ? ctx.db
          .query("surveys")
          .withIndex("by_organization_status", (q) =>
            q.eq("organizationId", args.organizationId).eq("status", status)
          )
      : ctx.db
          .query("surveys")
          .withIndex("by_organization", (q) =>
            q.eq("organizationId", args.organizationId)
          );

    const surveys = await surveysQuery.order("desc").take(MAX_SURVEYS_LISTED);

    return await Promise.all(
      surveys.map(async (survey) => ({
        _id: survey._id,
        completedCount: completedSoFar(survey),
        completionRate: survey.completionRate,
        createdAt: survey.createdAt,
        description: survey.description,
        endsAt: survey.endsAt,
        linkEnabled: survey.linkEnabled ?? false,
        questionCount: (await loadSurveyQuestions(ctx, survey._id)).length,
        responseCount: survey.responseCount,
        responsesLast7Days: await countLast7Days(
          ctx,
          survey._id,
          MAX_WEEK_COUNT_LISTED
        ),
        startsAt: survey.startsAt,
        status: survey.status,
        title: survey.title,
        triggerType: survey.triggerType,
        updatedAt: survey.updatedAt,
      }))
    );
  },
  returns: v.array(
    v.object({
      _id: v.id("surveys"),
      completedCount: v.number(),
      completionRate: v.number(),
      createdAt: v.number(),
      description: v.optional(v.string()),
      endsAt: v.optional(v.number()),
      linkEnabled: v.boolean(),
      questionCount: v.number(),
      responseCount: v.number(),
      responsesLast7Days: cappedCountValidator,
      startsAt: v.optional(v.number()),
      status: surveyStatusValidator,
      title: v.string(),
      triggerType: triggerTypeValidator,
      updatedAt: v.number(),
    })
  ),
});

const loadViewerMembership = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const user = await authComponent.safeGetAuthUser(ctx);
  return user ? await getOrgMembership(ctx, organizationId, user._id) : null;
};

/**
 * One survey for its organization's members, or null when the id is malformed,
 * unknown, or belongs to an organization the viewer isn't in. `canEdit` tells
 * the dashboard whether to offer admin-only controls.
 */
export const get = query({
  args: {
    surveyId: v.string(),
  },
  handler: async (ctx, args) => {
    const surveyId = ctx.db.normalizeId("surveys", args.surveyId);
    const survey = surveyId ? await ctx.db.get(surveyId) : null;
    const membership =
      survey && (await loadViewerMembership(ctx, survey.organizationId));
    if (!(survey && membership)) {
      return null;
    }

    const questions = sortByOrder(await loadSurveyQuestions(ctx, survey._id));

    return {
      _id: survey._id,
      canEdit: isOrgAdmin(membership.role),
      completedCount: completedSoFar(survey),
      completionRate: survey.completionRate,
      createdAt: survey.createdAt,
      createdBy: survey.createdBy,
      description: survey.description,
      display: displayOf(survey.display),
      endings: endingsOf(survey.endings),
      endsAt: survey.endsAt,
      linkEnabled: survey.linkEnabled ?? false,
      maxResponses: survey.maxResponses,
      organizationId: survey.organizationId,
      questions: questions.map((question) => ({
        _id: question._id,
        config: question.config,
        description: question.description,
        logic: question.logic,
        next: question.next,
        order: question.order,
        required: question.required,
        title: question.title,
        type: question.type,
      })),
      responseCount: survey.responseCount,
      startsAt: survey.startsAt,
      status: survey.status,
      title: survey.title,
      triggerConfig: survey.triggerConfig,
      triggerType: survey.triggerType,
      updatedAt: survey.updatedAt,
    };
  },
  returns: v.union(
    v.object({
      _id: v.id("surveys"),
      canEdit: v.boolean(),
      completedCount: v.number(),
      completionRate: v.number(),
      createdAt: v.number(),
      createdBy: v.string(),
      description: v.optional(v.string()),
      display: surveyDisplayValidator,
      endings: v.array(surveyEndingValidator),
      endsAt: v.optional(v.number()),
      linkEnabled: v.boolean(),
      maxResponses: v.optional(v.number()),
      organizationId: v.id("organizations"),
      questions: v.array(
        v.object({
          _id: v.id("surveyQuestions"),
          config: questionConfigValidator,
          description: v.optional(v.string()),
          logic: v.optional(v.array(logicRuleValidator)),
          next: v.optional(flowTargetValidator),
          order: v.number(),
          required: v.boolean(),
          title: v.string(),
          type: questionTypeValidator,
        })
      ),
      responseCount: v.number(),
      startsAt: v.optional(v.number()),
      status: surveyStatusValidator,
      title: v.string(),
      triggerConfig: triggerConfigValidator,
      triggerType: triggerTypeValidator,
      updatedAt: v.number(),
    }),
    v.null()
  ),
});

export const listResponses = query({
  args: {
    paginationOpts: paginationOptsValidator,
    status: v.optional(responseStatusValidator),
    surveyId: v.id("surveys"),
  },
  handler: async (ctx, args) => {
    await loadSurveyForMember(ctx, args.surveyId);
    return await listResponseRows(ctx, args);
  },
  returns: paginationResultValidator(responseRowValidator),
});

/**
 * One response with every step the respondent saw, or null when the id is
 * malformed, unknown, or from an organization the viewer isn't in.
 */
export const getResponse = query({
  args: { responseId: v.string() },
  handler: async (ctx, args) => {
    const responseId = ctx.db.normalizeId("surveyResponses", args.responseId);
    const response = responseId ? await ctx.db.get(responseId) : null;
    const survey = response && (await ctx.db.get(response.surveyId));
    const membership =
      survey && (await loadViewerMembership(ctx, survey.organizationId));
    return response && survey && membership
      ? await loadResponseDetail(ctx, survey, response)
      : null;
  },
  returns: v.union(responseDetailValidator, v.null()),
});

/** Every answer to one question, newest first; an empty list once the question is deleted. */
export const listQuestionAnswers = query({
  args: {
    paginationOpts: paginationOptsValidator,
    period: v.optional(surveyPeriodValidator),
    questionId: v.id("surveyQuestions"),
  },
  handler: async (ctx, args) => {
    const question = await ctx.db.get(args.questionId);
    if (!question) {
      return { continueCursor: "", isDone: true, page: [] };
    }
    return await listAnswerRows(ctx, {
      paginationOpts: args.paginationOpts,
      questionId: question._id,
      since: startOfPeriod(args.period),
      survey: await loadSurveyForMember(ctx, question.surveyId),
    });
  },
  returns: paginationResultValidator(questionAnswerValidator),
});

export const exportResponses = query({
  args: {
    period: v.optional(surveyPeriodValidator),
    surveyId: v.id("surveys"),
  },
  handler: async (ctx, args) => {
    await loadSurveyForMember(ctx, args.surveyId);

    const questions = sortByOrder(
      await loadSurveyQuestions(ctx, args.surveyId)
    );
    const { answersByResponse, responses, truncated } =
      await loadRecentResponses(ctx, {
        limits: EXPORT_READ_LIMITS,
        since: startOfPeriod(args.period),
        surveyId: args.surveyId,
      });
    const users = await loadExternalUsers(ctx, responses);
    const questionsById = new Map(questions.map((q) => [q._id, q]));

    return {
      questions: questions
        .filter((question) => takesAnswer(question.type))
        .map((question) => ({
          _id: question._id,
          title: question.title,
          type: question.type,
        })),
      rows: responses.map((response) =>
        toExportRow(response, answersByResponse.get(response._id) ?? [], {
          questionsById,
          users,
        })
      ),
      truncated,
    };
  },
  returns: v.object({
    questions: v.array(
      v.object({
        _id: v.id("surveyQuestions"),
        title: v.string(),
        type: questionTypeValidator,
      })
    ),
    rows: v.array(exportRowValidator),
    truncated: v.boolean(),
  }),
});
