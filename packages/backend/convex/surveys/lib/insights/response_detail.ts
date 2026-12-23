import type { SurveyEnding } from "@reflet/survey-core";
import { sortByOrder } from "@reflet/survey-core";
import type { PaginationOptions, PaginationResult } from "convex/server";
import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import {
  answerValueValidator,
  questionConfigValidator,
  questionTypeValidator,
  responseStatusValidator,
} from "../../tableFields";
import type { SurveyFlow } from "./response_path";
import {
  endingReachedBy,
  precedingScoreOf,
  precedingScoreValidator,
  responseStepsOf,
  stepOutcomeValidator,
} from "./response_path";
import {
  loadExternalUsers,
  loadResponseAnswers,
  loadSurveyQuestions,
  respondentOf,
  respondentValidator,
  responseFieldsOf,
  responseFieldsValidator,
} from "./response_rows";

const MAX_ANSWER_PAGE_SIZE = 100;

export const responseDetailValidator = v.object({
  ...responseFieldsValidator,
  _id: v.id("surveyResponses"),
  /** Start to finish; null until completed. */
  durationMs: v.union(v.number(), v.null()),
  ending: v.union(v.object({ id: v.string(), title: v.string() }), v.null()),
  respondent: respondentValidator,
  steps: v.array(
    v.object({
      config: questionConfigValidator,
      outcome: stepOutcomeValidator,
      questionId: v.id("surveyQuestions"),
      questionTitle: v.string(),
      questionType: questionTypeValidator,
      value: v.union(answerValueValidator, v.null()),
    })
  ),
  surveyId: v.id("surveys"),
});

export const questionAnswerValidator = v.object({
  _id: v.id("surveyAnswers"),
  answeredAt: v.number(),
  precedingScore: v.union(precedingScoreValidator, v.null()),
  respondent: respondentValidator,
  responseId: v.id("surveyResponses"),
  responseStatus: responseStatusValidator,
  value: answerValueValidator,
});

const loadFlow = async (
  ctx: QueryCtx,
  survey: Doc<"surveys">
): Promise<SurveyFlow> => ({
  endings: survey.endings,
  sortedQuestions: sortByOrder(await loadSurveyQuestions(ctx, survey._id)),
});

const loadSteps = async (
  ctx: QueryCtx,
  flow: SurveyFlow,
  response: Doc<"surveyResponses">
) =>
  responseStepsOf(flow, response, await loadResponseAnswers(ctx, response._id));

const summaryOf = (ending: SurveyEnding | null) =>
  ending && { id: ending.id, title: ending.title };

export const loadResponseDetail = async (
  ctx: QueryCtx,
  survey: Doc<"surveys">,
  response: Doc<"surveyResponses">
): Promise<Infer<typeof responseDetailValidator>> => {
  const steps = await loadSteps(ctx, await loadFlow(ctx, survey), response);
  const users = await loadExternalUsers(ctx, [response]);
  return {
    ...responseFieldsOf(response),
    _id: response._id,
    durationMs:
      response.completedAt === undefined
        ? null
        : response.completedAt - response.startedAt,
    ending: summaryOf(endingReachedBy(response, survey.endings)),
    respondent: respondentOf(response, users),
    steps: steps.map(({ answer, outcome, question }) => ({
      config: question.config,
      outcome,
      questionId: question._id,
      questionTitle: question.title,
      questionType: question.type,
      value: answer?.value ?? null,
    })),
    surveyId: survey._id,
  };
};

type AnswerWithResponse = [Doc<"surveyAnswers">, Doc<"surveyResponses">];

const loadResponsesSince = async (
  ctx: QueryCtx,
  answers: readonly Doc<"surveyAnswers">[],
  since: number
): Promise<AnswerWithResponse[]> => {
  const pairs = await Promise.all(
    answers.map(async (answer): Promise<AnswerWithResponse[]> => {
      const response = await ctx.db.get(answer.responseId);
      return response && response.startedAt >= since
        ? [[answer, response]]
        : [];
    })
  );
  return pairs.flat();
};

/** A page can hold fewer rows than asked for: blank answers and answers on a branch the respondent left are dropped. */
export const listAnswerRows = async (
  ctx: QueryCtx,
  {
    paginationOpts,
    questionId,
    since,
    survey,
  }: {
    paginationOpts: PaginationOptions;
    questionId: Id<"surveyQuestions">;
    since: number;
    survey: Doc<"surveys">;
  }
): Promise<PaginationResult<Infer<typeof questionAnswerValidator>>> => {
  const result = await ctx.db
    .query("surveyAnswers")
    .withIndex("by_question_date", (q) =>
      q.eq("questionId", questionId).gte("answeredAt", since)
    )
    .order("desc")
    .paginate({
      ...paginationOpts,
      numItems: Math.min(paginationOpts.numItems, MAX_ANSWER_PAGE_SIZE),
    });
  const flow = await loadFlow(ctx, survey);
  const answered = await loadResponsesSince(ctx, result.page, since);
  const users = await loadExternalUsers(
    ctx,
    answered.map(([, response]) => response)
  );
  const rows = await Promise.all(
    answered.map(async ([answer, response]) => {
      const steps = await loadSteps(ctx, flow, response);
      return {
        _id: answer._id,
        answeredAt: answer.answeredAt,
        isCounted: steps.some((step) => step.answer?._id === answer._id),
        precedingScore: precedingScoreOf(steps, questionId),
        respondent: respondentOf(response, users),
        responseId: response._id,
        responseStatus: response.status,
        value: answer.value,
      };
    })
  );
  return {
    ...result,
    page: rows.flatMap(({ isCounted, ...row }) => (isCounted ? [row] : [])),
  };
};
