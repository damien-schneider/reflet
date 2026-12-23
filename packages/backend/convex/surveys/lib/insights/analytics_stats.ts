import type { SurveyEnding } from "@reflet/survey-core";
import { endingsOf, npsBreakdown, sortByOrder } from "@reflet/survey-core";
import type { Infer, ObjectType } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import { firstOfLastUtcDays } from "../../../shared/utc_time";
import { completedSoFar, completionPercent } from "../completed_count";
import type { SurveyPeriod } from "./periods";
import { startOfPeriod, surveyPeriodValidator, trendDaysOf } from "./periods";
import type { QuestionTallies } from "./question_stats";
import {
  questionStatsOf,
  questionStatsValidator,
  tallyResponses,
} from "./question_stats";
import type { RecentResponses } from "./recent_responses";
import { ANALYTICS_READ_LIMITS, loadRecentResponses } from "./recent_responses";
import { endingReachedBy, responseStepsOf } from "./response_path";
import { loadSurveyQuestions } from "./response_rows";
import {
  loadFirstResponseAt,
  loadWeekOverWeek,
  weekOverWeekValidator,
} from "./response_volume";

const ISO_DATE_LENGTH = "YYYY-MM-DD".length;

const sampleBreakdownFields = {
  abandonedResponses: v.number(),
  endings: v.array(
    v.object({ count: v.number(), endingId: v.string(), title: v.string() })
  ),
  inProgressResponses: v.number(),
  medianCompletionMs: v.union(v.number(), v.null()),
  nps: v.union(
    v.object({
      detractors: v.number(),
      passives: v.number(),
      promoters: v.number(),
      questionId: v.id("surveyQuestions"),
      score: v.union(v.number(), v.null()),
      total: v.number(),
    }),
    v.null()
  ),
  questionStats: v.array(questionStatsValidator),
  responsesByDay: v.array(
    v.object({
      completed: v.number(),
      date: v.string(),
      started: v.number(),
    })
  ),
};

const totalsFields = {
  completedResponses: v.number(),
  completionRate: v.number(),
  /** True when the period has more responses than `totalResponses`; never for all time. */
  isTotalCapped: v.boolean(),
  totalResponses: v.number(),
};

export const surveyAnalyticsValidator = v.object({
  ...sampleBreakdownFields,
  ...totalsFields,
  firstResponseAt: v.union(v.number(), v.null()),
  period: surveyPeriodValidator,
  /** Responses behind the breakdowns when there are more than one query may read; null when every response was read. */
  sampledResponses: v.union(v.number(), v.null()),
  weekOverWeek: weekOverWeekValidator,
});

export type SurveyAnalytics = Infer<typeof surveyAnalyticsValidator>;

type Response = Doc<"surveyResponses">;

const utcDate = (timestamp: number): string =>
  new Date(timestamp).toISOString().slice(0, ISO_DATE_LENGTH);

const responsesByDay = (
  responses: readonly Response[],
  trendDays: number
): SurveyAnalytics["responsesByDay"] => {
  const days = new Map<string, { completed: number; started: number }>();
  for (let daysLeft = trendDays; daysLeft > 0; daysLeft -= 1) {
    days.set(utcDate(firstOfLastUtcDays(daysLeft)), {
      completed: 0,
      started: 0,
    });
  }
  for (const response of responses) {
    const startedDay = days.get(utcDate(response.startedAt));
    if (startedDay) {
      startedDay.started += 1;
    }
    const completedDay =
      response.status === "completed" && response.completedAt !== undefined
        ? days.get(utcDate(response.completedAt))
        : undefined;
    if (completedDay) {
      completedDay.completed += 1;
    }
  }
  return [...days].map(([date, counts]) => ({ date, ...counts }));
};

const medianCompletionMs = (completed: readonly Response[]): number | null => {
  const durations = completed
    .flatMap((response) =>
      response.completedAt === undefined
        ? []
        : [response.completedAt - response.startedAt]
    )
    .sort((a, b) => a - b);
  if (durations.length === 0) {
    return null;
  }
  const middle = Math.floor(durations.length / 2);
  const upper = durations[middle] ?? 0;
  return durations.length % 2 === 0
    ? Math.round(((durations[middle - 1] ?? upper) + upper) / 2)
    : upper;
};

const endingCounts = (
  completed: readonly Response[],
  storedEndings: readonly SurveyEnding[] | undefined
): SurveyAnalytics["endings"] => {
  const reached = completed.map(
    (response) => endingReachedBy(response, storedEndings)?.id
  );
  return endingsOf(storedEndings).map((ending) => ({
    count: reached.filter((endingId) => endingId === ending.id).length,
    endingId: ending.id,
    title: ending.title,
  }));
};

const npsOf = (
  sortedQuestions: readonly Doc<"surveyQuestions">[],
  tallies: QuestionTallies
): SurveyAnalytics["nps"] => {
  const question = sortedQuestions.find(({ type }) => type === "nps");
  if (!question) {
    return null;
  }
  const scores = (tallies.get(question._id)?.answers ?? []).flatMap(
    ({ value }) => (typeof value === "number" ? [value] : [])
  );
  return { questionId: question._id, ...npsBreakdown(scores) };
};

const summarizeSample = (
  { answersByResponse, responses }: RecentResponses,
  {
    endings,
    questions,
    trendDays,
  }: {
    endings: readonly SurveyEnding[] | undefined;
    questions: readonly Doc<"surveyQuestions">[];
    trendDays: number;
  }
): ObjectType<typeof sampleBreakdownFields> => {
  const sortedQuestions = sortByOrder(questions);
  const tallies = tallyResponses(
    responses.map((response) =>
      responseStepsOf(
        { endings, sortedQuestions },
        response,
        answersByResponse.get(response._id) ?? []
      )
    )
  );
  const withStatus = (status: Response["status"]) =>
    responses.filter((response) => response.status === status);
  const completed = withStatus("completed");

  return {
    abandonedResponses: withStatus("abandoned").length,
    endings: endingCounts(completed, endings),
    inProgressResponses: withStatus("in_progress").length,
    medianCompletionMs: medianCompletionMs(completed),
    nps: npsOf(sortedQuestions, tallies),
    questionStats: sortedQuestions.map((question) =>
      questionStatsOf(question, tallies)
    ),
    responsesByDay: responsesByDay(responses, trendDays),
  };
};

const totalsOf = (
  survey: Doc<"surveys">,
  period: SurveyPeriod,
  { responses, truncated }: RecentResponses
): ObjectType<typeof totalsFields> => {
  if (period === "all") {
    return {
      completedResponses: completedSoFar(survey),
      completionRate: survey.completionRate,
      isTotalCapped: false,
      totalResponses: survey.responseCount,
    };
  }
  const completedResponses = responses.filter(
    ({ status }) => status === "completed"
  ).length;
  return {
    completedResponses,
    completionRate: completionPercent(completedResponses, responses.length),
    isTotalCapped: truncated,
    totalResponses: responses.length,
  };
};

export const computeSurveyAnalytics = async (
  ctx: QueryCtx,
  survey: Doc<"surveys">,
  period: SurveyPeriod = "all"
): Promise<SurveyAnalytics> => {
  const since = startOfPeriod(period);
  const questions = await loadSurveyQuestions(ctx, survey._id);
  const sample = await loadRecentResponses(ctx, {
    limits: ANALYTICS_READ_LIMITS,
    since,
    surveyId: survey._id,
  });
  return {
    ...summarizeSample(sample, {
      endings: survey.endings,
      questions,
      trendDays: trendDaysOf(period),
    }),
    ...totalsOf(survey, period, sample),
    firstResponseAt: await loadFirstResponseAt(ctx, survey._id, since),
    period,
    sampledResponses: sample.truncated ? sample.responses.length : null,
    weekOverWeek: await loadWeekOverWeek(ctx, survey._id),
  };
};
