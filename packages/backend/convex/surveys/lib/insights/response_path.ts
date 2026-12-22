import type { AnswerValue, SurveyEnding } from "@reflet/survey-core";
import {
  endingsOf,
  isEmptyAnswer,
  NPS_MAX,
  ratingRange,
  takesAnswer,
  walkPath,
} from "@reflet/survey-core";
import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../../_generated/dataModel";

type Question = Doc<"surveyQuestions">;
type Answer = Doc<"surveyAnswers">;

/** `passed` is a statement they continued past; `left` and `answering` are where they stopped. */
export const stepOutcomeValidator = v.union(
  v.literal("answered"),
  v.literal("passed"),
  v.literal("skipped"),
  v.literal("left"),
  v.literal("answering")
);

export interface ResponseStep {
  answer: Answer | null;
  outcome: Infer<typeof stepOutcomeValidator>;
  question: Question;
}

/** The survey as it is now, questions in display order. */
export interface SurveyFlow {
  endings: readonly SurveyEnding[] | undefined;
  sortedQuestions: readonly Question[];
}

const latestAnswerPerQuestion = (
  answers: readonly Answer[]
): Map<string, Answer> => {
  const latest = new Map<string, Answer>();
  for (const answer of answers) {
    const known = latest.get(answer.questionId);
    if (!known || answer.answeredAt > known.answeredAt) {
      latest.set(answer.questionId, answer);
    }
  }
  return latest;
};

const pathOf = (
  { endings, sortedQuestions }: SurveyFlow,
  answers: readonly Answer[]
): { answer: Answer | null; question: Question }[] => {
  const latest = latestAnswerPerQuestion(answers);
  const values = new Map<string, AnswerValue>();
  for (const [questionId, { value }] of latest) {
    values.set(questionId, value);
  }
  return walkPath(sortedQuestions, values, endings).questions.map(
    (question) => {
      const answer = takesAnswer(question.type) && latest.get(question._id);
      return {
        answer: answer && !isEmptyAnswer(answer.value) ? answer : null,
        question,
      };
    }
  );
};

/** Null for a required question left empty: the respondent was never shown it as required. */
const outcomeBeforeStop = ({
  answer,
  question,
}: Omit<ResponseStep, "outcome">): ResponseStep["outcome"] | null => {
  if (answer) {
    return "answered";
  }
  if (!takesAnswer(question.type)) {
    return "passed";
  }
  return question.required ? null : "skipped";
};

/**
 * The screens a respondent saw, in order. Someone who stopped early did so at
 * the first screen after their last answer; optional questions before that point
 * were skipped. Questions added after the response started were never seen.
 */
export const responseStepsOf = (
  flow: SurveyFlow,
  response: Doc<"surveyResponses">,
  answers: readonly Answer[]
): ResponseStep[] => {
  const path = pathOf(flow, answers).filter(
    ({ answer, question }) =>
      answer !== null || question._creationTime <= response._creationTime
  );
  const stopIndex =
    response.status === "completed"
      ? path.length
      : path.findLastIndex(({ answer }) => answer !== null) + 1;
  const steps = path.slice(0, stopIndex).flatMap((step): ResponseStep[] => {
    const outcome = outcomeBeforeStop(step);
    return outcome ? [{ ...step, outcome }] : [];
  });
  const stop = path[stopIndex];
  if (stop) {
    const outcome = response.status === "abandoned" ? "left" : "answering";
    steps.push({ ...stop, outcome });
  }
  return steps;
};

/** Completions with no ending, the retired default ending, or a since-deleted ending count toward the first ending. */
export const endingReachedBy = (
  response: Doc<"surveyResponses">,
  storedEndings: readonly SurveyEnding[] | undefined
): SurveyEnding | null => {
  if (response.status !== "completed") {
    return null;
  }
  const endings = endingsOf(storedEndings);
  return (
    endings.find(({ id }) => id === response.endingId) ?? endings[0] ?? null
  );
};

export const precedingScoreValidator = v.object({
  /** Top of the scale, so the screen can say "4 of 5". */
  max: v.number(),
  questionId: v.id("surveyQuestions"),
  questionType: v.union(v.literal("nps"), v.literal("rating")),
  value: v.number(),
});

export type PrecedingScore = Infer<typeof precedingScoreValidator>;

const scoreOf = ({ answer, question }: ResponseStep): PrecedingScore | null => {
  if (typeof answer?.value !== "number") {
    return null;
  }
  const score = { questionId: question._id, value: answer.value };
  switch (question.type) {
    case "nps":
      return { ...score, max: NPS_MAX, questionType: "nps" };
    case "rating":
      return {
        ...score,
        max: ratingRange(question.config).max,
        questionType: "rating",
      };
    default:
      return null;
  }
};

/** The last score or rating the respondent gave before this question. */
export const precedingScoreOf = (
  steps: readonly ResponseStep[],
  questionId: Id<"surveyQuestions">
): PrecedingScore | null => {
  let score: PrecedingScore | null = null;
  for (const step of steps) {
    if (step.question._id === questionId) {
      return score;
    }
    score = scoreOf(step) ?? score;
  }
  return null;
};
