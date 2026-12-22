import type {
  QuestionConfig,
  SurveyDisplay,
  TriggerConfig,
} from "@reflet/survey-core";
import {
  displayIssue,
  questionConfigIssue,
  triggerConfigIssue,
} from "@reflet/survey-core";
import { ConvexError } from "convex/values";

/** Numbers outside what respondents' clients can honour are rejected before they're stored. */
export const assertSettingsInRange = (content: {
  configs?: readonly (QuestionConfig | undefined)[];
  display?: SurveyDisplay;
  triggerConfig?: TriggerConfig;
}): void => {
  const issue =
    (content.configs ?? []).map(questionConfigIssue).find(Boolean) ??
    triggerConfigIssue(content.triggerConfig) ??
    displayIssue(content.display);
  if (issue) {
    throw new ConvexError(issue);
  }
};
