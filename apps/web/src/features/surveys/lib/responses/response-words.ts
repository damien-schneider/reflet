import type {
  AnswerValue,
  QuestionConfig,
  QuestionType,
} from "@reflet/survey-core";
import {
  NPS_DETRACTOR_MAX,
  NPS_MAX,
  NPS_PROMOTER_MIN,
  ratingFace,
  ratingRange,
} from "@reflet/survey-core";
import type {
  Respondent,
  ResponseDetail,
  ResponseStatus,
  ResponseStep,
  ResponseSummary,
} from "@/features/surveys/lib/responses/response-types";
import type { ResultQuestion } from "@/features/surveys/lib/results/analytics-types";
import { formatTimeTaken } from "@/features/surveys/lib/results/numbers";

const ANONYMOUS_ID_CHARS = 6;

export const STATUS_WORDS = {
  abandoned: "Left partway",
  completed: "Finished",
  in_progress: "Still answering",
} as const satisfies Record<ResponseStatus, string>;

/** The name they gave, else a way to tell two strangers apart. */
export const respondentName = ({
  email,
  id,
  identified,
  name,
}: Respondent): string => {
  if (identified) {
    return name?.trim() || email?.trim() || id || "Anonymous";
  }
  return id ? `Anonymous · ${id.slice(0, ANONYMOUS_ID_CHARS)}` : "Anonymous";
};

interface AnsweredWith {
  config?: QuestionConfig;
  type: QuestionType;
  value: AnswerValue;
}

/** An answer in one line: "9 of 10", "Yes", "Speed, Price". */
export const answerWords = ({ config, type, value }: AnsweredWith): string => {
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (typeof value === "string") {
    return value.trim();
  }
  if (type === "nps") {
    return `${value} of ${NPS_MAX}`;
  }
  const { max } = ratingRange(config);
  const words = `${value} of ${max}`;
  return config?.ratingStyle === "emoji"
    ? `${ratingFace(value, config)} ${words}`
    : words;
};

const NOTHING_YET = {
  abandoned: "Left before the first answer",
  completed: "Finished without an answer",
  in_progress: "No answer yet",
} as const satisfies Record<ResponseStatus, string>;

export interface ResponseLine {
  isAnswer: boolean;
  text: string;
}

/** What somebody said, in the order of the questions, on one line. */
export const responseLine = (
  { answers, status }: Pick<ResponseSummary, "answers" | "status">,
  questions: readonly ResultQuestion[]
): ResponseLine => {
  const orderOf = new Map(questions.map(({ _id }, index) => [_id, index]));
  const configOf = new Map(questions.map(({ _id, config }) => [_id, config]));
  const words = answers
    .toSorted(
      (a, b) =>
        (orderOf.get(a.questionId) ?? questions.length) -
        (orderOf.get(b.questionId) ?? questions.length)
    )
    .map(({ questionId, questionType, value }) =>
      answerWords({
        config: configOf.get(questionId),
        type: questionType,
        value,
      })
    )
    .filter((text) => text.length > 0);
  return words.length > 0
    ? { isAnswer: true, text: words.join(" · ") }
    : { isAnswer: false, text: NOTHING_YET[status] };
};

/** "Finished in 41s", "Left partway", "Still answering". */
export const outcomeWords = ({
  durationMs,
  status,
}: Pick<ResponseDetail, "durationMs" | "status">): string =>
  status === "completed" && durationMs !== null
    ? `${STATUS_WORDS.completed} in ${formatTimeTaken(durationMs)}`
    : STATUS_WORDS[status];

const NO_ANSWER_WORDS = {
  answered: "No answer",
  answering: "Has not answered this yet",
  left: "Left the survey here",
  passed: "Read this and went on",
  skipped: "Skipped",
} as const satisfies Record<ResponseStep["outcome"], string>;

/** What stands in for an answer. A statement is read, not answered. */
export const noAnswerWords = ({
  outcome,
  questionType,
}: Pick<ResponseStep, "outcome" | "questionType">): string =>
  questionType === "statement" && outcome === "answering"
    ? "Has not gone on from here yet"
    : NO_ANSWER_WORDS[outcome];

/** Only an address a browser opens as a page may become a link. */
export const safePageHref = (pageUrl: string): string | null => {
  if (!URL.canParse(pageUrl)) {
    return null;
  }
  const { href, protocol } = new URL(pageUrl);
  return protocol === "https:" || protocol === "http:" ? href : null;
};

/** The name the Net Promoter Score gives to a score. */
export const npsGroup = (score: number): string => {
  if (score <= NPS_DETRACTOR_MAX) {
    return "Detractor";
  }
  return score >= NPS_PROMOTER_MIN ? "Promoter" : "Passive";
};
