import { NPS_MAX, NPS_MIN, ratingRange } from "./defaults";
import type { QuestionConfig, SurveyDisplay, TriggerConfig } from "./types";

/** Longest character limit a text question may ask for. */
export const MAX_TEXT_CHARS_LIMIT = 10_000;
const FULL_SAMPLE_PERCENT = 100;

const isWholeIn = (value: number, min: number, max: number): boolean =>
  Number.isInteger(value) && value >= min && value <= max;

export const characterLimitIssue = (maxLength: number): string | null =>
  isWholeIn(maxLength, 1, MAX_TEXT_CHARS_LIMIT)
    ? null
    : `The character limit must be a whole number from 1 to ${MAX_TEXT_CHARS_LIMIT.toLocaleString("en-US")}.`;

/** Why a question's numeric settings can't be stored, or null when they can. */
export const questionConfigIssue = (
  config: QuestionConfig | undefined
): string | null => {
  if (config?.maxLength !== undefined) {
    const issue = characterLimitIssue(config.maxLength);
    if (issue) {
      return issue;
    }
  }
  if (config?.minValue === undefined && config?.maxValue === undefined) {
    return null;
  }
  const { max, min } = ratingRange(config);
  const withinScale =
    isWholeIn(min, NPS_MIN, NPS_MAX) && isWholeIn(max, NPS_MIN, NPS_MAX);
  return withinScale && min < max
    ? null
    : `A scale must use whole numbers from ${NPS_MIN} to ${NPS_MAX}, low end first.`;
};

/** Why a trigger's numeric settings can't be stored, or null when they can. */
export const triggerConfigIssue = (
  config: TriggerConfig | undefined
): string | null => {
  const { delayMs, sampleRate } = config ?? {};
  if (delayMs !== undefined && !(Number.isFinite(delayMs) && delayMs >= 0)) {
    return "The delay must be 0 seconds or more.";
  }
  if (
    sampleRate !== undefined &&
    !isWholeIn(sampleRate, 1, FULL_SAMPLE_PERCENT)
  ) {
    return "The share of visitors must be a whole percentage from 1 to 100.";
  }
  return null;
};

/** Why display settings can't be stored, or null when they can. */
export const displayIssue = (
  display: SurveyDisplay | undefined
): string | null => {
  const recontactDays = display?.recontactDays;
  return recontactDays === undefined ||
    isWholeIn(recontactDays, 1, Number.MAX_SAFE_INTEGER)
    ? null
    : "Days between showings must be a whole number, 1 or more.";
};
