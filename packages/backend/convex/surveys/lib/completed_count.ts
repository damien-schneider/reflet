import type { Doc } from "../../_generated/dataModel";

export type SurveyCounts = Pick<
  Doc<"surveys">,
  "completedCount" | "completionRate" | "responseCount"
>;

const PERCENT = 100;

export const completionPercent = (completed: number, total: number): number =>
  total > 0 ? Math.round((completed / total) * PERCENT) : 0;

// Surveys created before completedCount existed only stored the rounded rate.
export const completedSoFar = (survey: SurveyCounts): number =>
  survey.completedCount ??
  Math.round((survey.completionRate * survey.responseCount) / PERCENT);
