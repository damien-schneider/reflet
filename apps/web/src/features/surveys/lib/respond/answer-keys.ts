import type { AnswerValue, SurveyQuestion } from "@reflet/survey-core";
import { NPS_MAX, NPS_MIN, ratingRange } from "@reflet/survey-core";

const DIGIT = /^\d$/;

/** Two digits make ten: "1", then "0". */
const scaleValue = (
  digit: number,
  { max, min }: { max: number; min: number },
  current: AnswerValue | undefined
): number | null => {
  const joined = typeof current === "number" ? current * 10 + digit : digit;
  if (joined > 9 && joined <= max) {
    return joined;
  }
  return digit >= min && digit <= max ? digit : null;
};

const YES_OR_NO: Readonly<Record<string, boolean>> = { n: false, y: true };

/** In the order of the survey, with what they typed themselves at the end. */
export const toggledChoice = (
  choices: readonly string[],
  picked: readonly string[],
  choice: string
): string[] => {
  const listed = new Set(choices);
  const next = new Set(picked);
  if (!next.delete(choice)) {
    next.add(choice);
  }
  return [
    ...choices.filter((item) => next.has(item)),
    ...picked.filter((item) => !listed.has(item)),
  ];
};

/**
 * What a key answers, or null when it means nothing here. A key only chooses:
 * Enter goes on, so a slip of the finger can be corrected.
 */
export const answerByKey = (
  key: string,
  question: SurveyQuestion,
  current: AnswerValue | undefined
): AnswerValue | null => {
  if (question.type === "boolean") {
    return YES_OR_NO[key.toLowerCase()] ?? null;
  }
  if (!DIGIT.test(key)) {
    return null;
  }
  const digit = Number(key);
  if (question.type === "nps") {
    return scaleValue(digit, { max: NPS_MAX, min: NPS_MIN }, current);
  }
  if (question.type === "rating") {
    return scaleValue(digit, ratingRange(question.config), current);
  }
  const choices = question.config?.choices ?? [];
  const choice = choices[digit - 1];
  if (choice === undefined) {
    return null;
  }
  if (question.type === "single_choice") {
    return choice;
  }
  return question.type === "multiple_choice"
    ? toggledChoice(choices, Array.isArray(current) ? current : [], choice)
    : null;
};
