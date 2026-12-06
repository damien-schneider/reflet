import type { Doc } from "../../_generated/dataModel";

export type SurveyCounts = Pick<
  Doc<"surveys">,
  "completedCount" | "completionRate" | "responseCount"
>;

// Surveys created before completedCount existed only stored the rounded rate.
export const completedSoFar = (survey: SurveyCounts): number =>
  survey.completedCount ??
  Math.round((survey.completionRate * survey.responseCount) / 100);
