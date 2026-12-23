import {
  NPS_MAX,
  NPS_MIN,
  ratingRange,
  takesAnswer,
} from "@reflet/survey-core";
import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../../_generated/dataModel";
import { questionTypeValidator } from "../../tableFields";
import type { PrecedingScore, ResponseStep } from "./response_path";
import { precedingScoreOf, precedingScoreValidator } from "./response_path";

const RECENT_TEXT_ANSWER_LIMIT = 20;
const OTHER_ANSWER_LIMIT = 50;
const AVERAGE_PRECISION = 10;

type Question = Doc<"surveyQuestions">;

export const questionStatsValidator = v.object({
  answered: v.number(),
  averageValue: v.optional(v.number()),
  distribution: v.optional(
    v.array(v.object({ count: v.number(), label: v.string() }))
  ),
  /** The same people as `left`, under the name API clients already read. */
  dropOffs: v.number(),
  /** Whose response ends here: they closed it, or gave no answer for half an hour. */
  left: v.number(),
  order: v.number(),
  otherAnswerCount: v.optional(v.number()),
  /** The newest ones; `otherAnswerCount` has the full number. */
  otherAnswers: v.optional(v.array(v.string())),
  questionId: v.id("surveyQuestions"),
  /** Answered or stopped here; `seen` also counts those who skipped. */
  reached: v.number(),
  recentTextAnswers: v.optional(
    v.array(
      v.object({
        _id: v.id("surveyAnswers"),
        answeredAt: v.number(),
        precedingScore: v.union(precedingScoreValidator, v.null()),
        responseId: v.id("surveyResponses"),
        value: v.string(),
      })
    )
  ),
  seen: v.number(),
  skipped: v.number(),
  /** Stopped here for now, with an answer in the last half hour. */
  stillAnswering: v.number(),
  title: v.string(),
  type: questionTypeValidator,
});

export type QuestionStats = Infer<typeof questionStatsValidator>;

interface TalliedAnswer extends Doc<"surveyAnswers"> {
  precedingScore: PrecedingScore | null;
}

interface QuestionTally {
  answering: number;
  answers: TalliedAnswer[];
  left: number;
  passed: number;
  skipped: number;
}

export type QuestionTallies = ReadonlyMap<Id<"surveyQuestions">, QuestionTally>;

const emptyTally = (): QuestionTally => ({
  answering: 0,
  answers: [],
  left: 0,
  passed: 0,
  skipped: 0,
});

export const tallyResponses = (
  stepsPerResponse: readonly ResponseStep[][]
): QuestionTallies => {
  const tallies = new Map<Id<"surveyQuestions">, QuestionTally>();
  for (const steps of stepsPerResponse) {
    for (const { answer, outcome, question } of steps) {
      const tally = tallies.get(question._id) ?? emptyTally();
      tallies.set(question._id, tally);
      if (outcome !== "answered") {
        tally[outcome] += 1;
      } else if (answer) {
        tally.answers.push({
          ...answer,
          precedingScore: precedingScoreOf(steps, question._id),
        });
      }
    }
  }
  return tallies;
};

const averageOf = (values: readonly number[]): number | undefined =>
  values.length === 0
    ? undefined
    : Math.round(
        (values.reduce((sum, value) => sum + value, 0) / values.length) *
          AVERAGE_PRECISION
      ) / AVERAGE_PRECISION;

const scaleStats = (
  question: Question,
  answers: readonly TalliedAnswer[]
): Pick<QuestionStats, "averageValue" | "distribution"> => {
  const { max, min } =
    question.type === "nps"
      ? { max: NPS_MAX, min: NPS_MIN }
      : ratingRange(question.config);
  const values = answers.flatMap((answer) =>
    typeof answer.value === "number" ? [answer.value] : []
  );
  const distribution: NonNullable<QuestionStats["distribution"]> = [];
  for (let point = min; point <= max; point += 1) {
    distribution.push({
      count: values.filter((value) => value === point).length,
      label: String(point),
    });
  }
  return { averageValue: averageOf(values), distribution };
};

const choiceStats = (
  question: Question,
  answersNewestFirst: readonly TalliedAnswer[]
): Pick<
  QuestionStats,
  "distribution" | "otherAnswerCount" | "otherAnswers"
> => {
  const choices = question.config?.choices ?? [];
  const counts = new Map(choices.map((choice) => [choice, 0]));
  const otherAnswers: string[] = [];
  for (const answer of answersNewestFirst) {
    const picked = Array.isArray(answer.value) ? answer.value : [answer.value];
    for (const value of picked) {
      if (typeof value !== "string" || value.trim() === "") {
        continue;
      }
      const count = counts.get(value);
      if (count === undefined) {
        otherAnswers.push(value);
      } else {
        counts.set(value, count + 1);
      }
    }
  }
  return {
    distribution: choices.map((choice) => ({
      count: counts.get(choice) ?? 0,
      label: choice,
    })),
    otherAnswerCount: otherAnswers.length,
    otherAnswers: otherAnswers.slice(0, OTHER_ANSWER_LIMIT),
  };
};

const answerBreakdown = (
  question: Question,
  answersNewestFirst: readonly TalliedAnswer[]
): Partial<QuestionStats> => {
  switch (question.type) {
    case "rating":
    case "nps":
      return scaleStats(question, answersNewestFirst);
    case "single_choice":
    case "multiple_choice":
      return choiceStats(question, answersNewestFirst);
    case "boolean":
      return {
        distribution: [
          {
            count: answersNewestFirst.filter((a) => a.value === true).length,
            label: "Yes",
          },
          {
            count: answersNewestFirst.filter((a) => a.value === false).length,
            label: "No",
          },
        ],
      };
    case "text":
      return {
        recentTextAnswers: answersNewestFirst
          .flatMap((answer) =>
            typeof answer.value === "string"
              ? [
                  {
                    _id: answer._id,
                    answeredAt: answer.answeredAt,
                    precedingScore: answer.precedingScore,
                    responseId: answer.responseId,
                    value: answer.value,
                  },
                ]
              : []
          )
          .slice(0, RECENT_TEXT_ANSWER_LIMIT),
      };
    default:
      return {};
  }
};

export const questionStatsOf = (
  question: Question,
  tallies: QuestionTallies
): QuestionStats => {
  const tally = tallies.get(question._id) ?? emptyTally();
  const answered = takesAnswer(question.type)
    ? tally.answers.length
    : tally.passed;
  const stoppedHere = tally.left + tally.answering;
  const answersNewestFirst = [...tally.answers].sort(
    (a, b) => b.answeredAt - a.answeredAt
  );
  return {
    ...answerBreakdown(question, answersNewestFirst),
    answered,
    dropOffs: tally.left,
    left: tally.left,
    order: question.order,
    questionId: question._id,
    reached: answered + stoppedHere,
    seen: answered + stoppedHere + tally.skipped,
    skipped: tally.skipped,
    stillAnswering: tally.answering,
    title: question.title,
    type: question.type,
  };
};
