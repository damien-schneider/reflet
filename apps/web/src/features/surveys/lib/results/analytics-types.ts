import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

export type SurveyAnalytics = FunctionReturnType<
  typeof api.surveys.analytics.getAnalytics
>;
export type QuestionStat = SurveyAnalytics["questionStats"][number];
export type ResultQuestion = FlowSurvey["questions"][number];
export type TextAnswer = NonNullable<QuestionStat["recentTextAnswers"]>[number];
export type PrecedingScore = NonNullable<TextAnswer["precedingScore"]>;

/** Under this many answers a share says more about luck than about people. */
export const ENOUGH_ANSWERS = 5;

export type ResultsPeriod = SurveyAnalytics["period"];

export const PERIOD_OPTIONS: readonly {
  label: string;
  value: ResultsPeriod;
}[] = [
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "Last 90 days", value: "90d" },
  { label: "All time", value: "all" },
];
