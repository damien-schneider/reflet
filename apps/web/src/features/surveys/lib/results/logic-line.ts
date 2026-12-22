import type { AnswerValue } from "@reflet/survey-core";
import {
  flowEdges,
  NPS_DETRACTOR_MAX,
  NPS_MAX,
  NPS_MIN,
  NPS_PROMOTER_MIN,
  ratingRange,
  resolveNextStep,
} from "@reflet/survey-core";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type { ResultQuestion } from "@/features/surveys/lib/results/analytics-types";
import { orWords } from "@/features/surveys/lib/results/numbers";

type Flow = Pick<FlowSurvey, "endings" | "questions">;

const MAX_NAMED_CHOICES = 2;

const valuesBetween = (min: number, max: number): number[] =>
  Array.from({ length: max - min + 1 }, (_, index) => min + index);

/** Every answer the question can get, or `null` when they can't be listed. */
const possibleAnswers = (question: ResultQuestion): AnswerValue[] | null => {
  if (question.type === "nps") {
    return valuesBetween(NPS_MIN, NPS_MAX);
  }
  if (question.type === "rating") {
    const { max, min } = ratingRange(question.config);
    return valuesBetween(min, max);
  }
  if (question.type === "boolean") {
    return [true, false];
  }
  return question.type === "single_choice" && !question.config?.allowOther
    ? (question.config?.choices ?? null)
    : null;
};

/** The step an answer leads to, by its index; `null` for an ending. */
export const nextIndex = (
  flow: Flow,
  question: ResultQuestion,
  answer: AnswerValue | undefined
): number | null => {
  const step = resolveNextStep(flow, question, answer);
  return step.kind === "question"
    ? flow.questions.findIndex((other) => other._id === step.question._id)
    : null;
};

const numbersOf = (values: readonly AnswerValue[]): number[] =>
  values.flatMap((value) => (typeof value === "number" ? [value] : []));

/** "6 or less", "9 or more", "7 or 8", "3 to 5". */
const rangeWords = (values: number[], all: number[]): string => {
  const low = Math.min(...values);
  const high = Math.max(...values);
  if (values.length !== high - low + 1) {
    return orWords(values.map(String));
  }
  if (low === high) {
    return String(low);
  }
  if (low === Math.min(...all)) {
    return `${high} or less`;
  }
  if (high === Math.max(...all)) {
    return `${low} or more`;
  }
  return high - low === 1 ? `${low} or ${high}` : `${low} to ${high}`;
};

const answerWords = (values: AnswerValue[], all: AnswerValue[]): string => {
  const numbers = numbersOf(values);
  if (numbers.length > 0) {
    return rangeWords(numbers, numbersOf(all));
  }
  if (typeof values[0] === "boolean") {
    return values[0] ? "Yes" : "No";
  }
  return values.length > MAX_NAMED_CHOICES
    ? `one of ${values.length} answers`
    : orWords(values.map((value) => `“${String(value)}”`));
};

const subjectOf = (source: ResultQuestion, index: number): string =>
  source.type === "nps" ? "the score" : `step ${index + 1}`;

/** "Shown when the score is 6 or less", for a step only one question leads to. */
const conditionLine = (
  flow: Flow,
  source: ResultQuestion,
  index: number
): string | null => {
  const sourceIndex = flow.questions.indexOf(source);
  const all = possibleAnswers(source);
  const leading = all?.filter(
    (answer) => nextIndex(flow, source, answer) === index
  );
  if (!(all && leading) || leading.length === 0) {
    return `Shown for some answers to step ${sourceIndex + 1}`;
  }
  if (leading.length === all.length) {
    return sourceIndex === index - 1
      ? null
      : `Reached from step ${sourceIndex + 1}`;
  }
  return `Shown when ${subjectOf(source, sourceIndex)} is ${answerWords(leading, all)}`;
};

const sourcesOf = (flow: Flow, index: number): ResultQuestion[] => {
  const id = flow.questions[index]?._id;
  const from = new Set(
    flowEdges(flow.questions, flow.endings)
      .filter(
        ({ target }) => target.kind === "question" && target.questionId === id
      )
      .map((edge) => edge.from)
  );
  return flow.questions.filter((question) => from.has(question._id));
};

const hasRules = (question: ResultQuestion): boolean =>
  (question.logic?.length ?? 0) > 0;

/** How people come to this step, when not everyone does. */
export const arrivalLine = (flow: Flow, index: number): string | null => {
  if (index === 0) {
    return null;
  }
  const sources = sourcesOf(flow, index);
  const [source] = sources;
  if (source === undefined) {
    return "No path leads here";
  }
  if (sources.length > 1) {
    const steps = sources.map((one) => String(flow.questions.indexOf(one) + 1));
    return `Reached from step ${orWords(steps)}`;
  }
  if (!hasRules(source)) {
    return flow.questions.indexOf(source) === index - 1
      ? null
      : `Reached from step ${flow.questions.indexOf(source) + 1}`;
  }
  return conditionLine(flow, source, index);
};

/** Where this step leads, when that is not simply the next one. */
export const departureLine = (flow: Flow, index: number): string | null => {
  const question = flow.questions[index];
  if (!question) {
    return null;
  }
  const targets = flowEdges(flow.questions, flow.endings)
    .filter((edge) => edge.from === question._id)
    .map(({ target }) =>
      target.kind === "question"
        ? flow.questions.findIndex((other) => other._id === target.questionId)
        : null
    );
  const steps = [
    ...new Set(targets.filter((target) => target !== null && target >= 0)),
  ].sort((a, b) => Number(a) - Number(b));
  const canEnd = targets.includes(null);
  const isLast = index === flow.questions.length - 1;
  if (steps.length === 0) {
    return isLast ? null : "Then the survey ends";
  }
  const names = steps.map((step) => String(Number(step) + 1));
  if (steps.length === 1 && !canEnd) {
    return steps[0] === index + 1 ? null : `Then step ${names[0]}`;
  }
  const by = question.type === "nps" ? "by group" : "by answer";
  return `Then goes to step ${orWords(canEnd ? [...names, "the end"] : names)} ${by}`;
};

/** "detractors" when only one NPS group is asked this. */
export const audienceWord = (flow: Flow, index: number): string | null => {
  const sources = sourcesOf(flow, index);
  const [source] = sources;
  if (sources.length !== 1 || source?.type !== "nps") {
    return null;
  }
  const scores = valuesBetween(NPS_MIN, NPS_MAX).filter(
    (score) => nextIndex(flow, source, score) === index
  );
  const [low, high] = [Math.min(...scores), Math.max(...scores)];
  if (low === NPS_MIN && high === NPS_DETRACTOR_MAX) {
    return "detractors";
  }
  if (low === NPS_PROMOTER_MIN && high === NPS_MAX) {
    return "promoters";
  }
  return low === NPS_DETRACTOR_MAX + 1 && high === NPS_PROMOTER_MIN - 1
    ? "passives"
    : null;
};
