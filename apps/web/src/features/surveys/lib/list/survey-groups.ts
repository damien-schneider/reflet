import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { TRIGGER_LABELS } from "@/features/surveys/lib/constants";
import {
  countWords,
  percentWords,
} from "@/features/surveys/lib/results/numbers";
import type { SurveyStatus, SurveyStatusFilter } from "@/store/surveys";

export type SurveyListItem = FunctionReturnType<
  typeof api.surveys.queries.list
>[number];

export interface SurveyGroup {
  label: string;
  status: SurveyStatus;
  surveys: SurveyListItem[];
}

/** Surveys people can answer come first, the ones that are over come last. */
const GROUPS = [
  { label: "Live", status: "active" },
  { label: "Drafts", status: "draft" },
  { label: "Paused", status: "paused" },
  { label: "Closed", status: "closed" },
] as const satisfies readonly { label: string; status: SurveyStatus }[];

export const readStatusFilter = (value: string | null): SurveyStatusFilter =>
  GROUPS.find((group) => group.status === value)?.status ?? "all";

export const groupSurveys = (
  surveys: readonly SurveyListItem[]
): SurveyGroup[] =>
  GROUPS.map(({ label, status }) => ({
    label,
    status,
    surveys: surveys.filter((survey) => survey.status === status),
  })).filter((group) => group.surveys.length > 0);

const plural = (count: number, one: string, many = `${one}s`): string =>
  `${countWords(count)} ${count === 1 ? one : many}`;

/** "After feedback · 5 questions · link on". */
export const surveyLine = (survey: SurveyListItem): string =>
  [
    TRIGGER_LABELS[survey.triggerType],
    plural(survey.questionCount, "question"),
    survey.linkEnabled ? "link on" : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");

export const responsesWords = ({ responseCount }: SurveyListItem): string =>
  responseCount === 0 ? "No responses" : plural(responseCount, "response");

/** "81% finished · 12 this week". */
export const progressWords = (survey: SurveyListItem): string | null => {
  const { completedCount, responseCount, responsesLast7Days } = survey;
  if (responseCount === 0) {
    return null;
  }
  const finished = `${percentWords(completedCount, responseCount)} finished`;
  const { count, isCapped } = responsesLast7Days;
  return survey.status === "active" && count > 0
    ? `${finished} · ${countWords(count)}${isCapped ? "+" : ""} this week`
    : finished;
};

/** What is going on, in one sentence, for the top of the page. */
export const listSummary = (surveys: readonly SurveyListItem[]): string => {
  const live = surveys.filter(({ status }) => status === "active");
  const drafts = surveys.filter(({ status }) => status === "draft").length;
  if (surveys.length === 0) {
    return "Ask people one good question, in your product or with a link.";
  }
  if (live.length === 0) {
    return drafts === 0
      ? "Nothing is live."
      : `Nothing is live. ${plural(drafts, "draft is", "drafts are")} waiting.`;
  }
  const answers = live.reduce(
    (sum, { responsesLast7Days }) => sum + responsesLast7Days.count,
    0
  );
  const isCapped = live.some((survey) => survey.responsesLast7Days.isCapped);
  const week =
    answers === 0
      ? "No responses in the last 7 days."
      : `${isCapped ? `${countWords(answers)}+ responses` : plural(answers, "response")} in the last 7 days.`;
  return `${plural(live.length, "survey is", "surveys are")} live. ${week}`;
};
