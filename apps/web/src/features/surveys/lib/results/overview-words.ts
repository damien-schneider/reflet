import type {
  QuestionStat,
  ResultsPeriod,
  SurveyAnalytics,
} from "@/features/surveys/lib/results/analytics-types";
import { percentOf, personWords } from "@/features/surveys/lib/results/numbers";
import { countText } from "@/lib/count-words";

/** Under this many responses "most people" would be a handful. */
const ENOUGH_FOR_INSIGHT = 20;
const TREND_DAYS = 7;

const PERIOD_WORDS: Record<ResultsPeriod, string> = {
  "7d": "in the last 7 days",
  "30d": "in the last 30 days",
  "90d": "in the last 90 days",
  all: "so far",
};

const dayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
});
const dayWithYearFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dateWords = (at: number, now: number): string =>
  new Date(at).getFullYear() === new Date(now).getFullYear()
    ? dayFormat.format(at)
    : dayWithYearFormat.format(at);

/** "57", "10,000+" when there are more than the backend counts. */
export const totalWords = ({
  isTotalCapped,
  totalResponses,
}: Pick<SurveyAnalytics, "isTotalCapped" | "totalResponses">): string =>
  `${countText(totalResponses)}${isTotalCapped ? "+" : ""}`;

/** "57 responses since November 15.", or in the chosen period. */
export const responsesSentence = (
  analytics: SurveyAnalytics,
  now: number
): string => {
  const { firstResponseAt, isTotalCapped, period, totalResponses } = analytics;
  if (totalResponses === 0) {
    return firstResponseAt === null
      ? "No responses yet."
      : `No responses ${PERIOD_WORDS[period]}.`;
  }
  const noun =
    totalResponses === 1 && !isTotalCapped ? "response" : "responses";
  const when =
    period === "all" && firstResponseAt !== null
      ? `since ${dateWords(firstResponseAt, now)}`
      : PERIOD_WORDS[period];
  return `${totalWords(analytics)} ${noun} ${when}.`;
};

export interface Insight {
  /** Which step, from 0. */
  index: number;
  text: string;
}

/** The step that lost the most people; ties go to the one that lost the larger share. */
const worstStep = (stats: readonly QuestionStat[]): QuestionStat | undefined =>
  [...stats]
    .filter((stat) => stat.left > 0)
    .sort((a, b) => b.left - a.left || b.left / b.seen - a.left / a.seen)[0];

export const insightOf = (analytics: SurveyAnalytics): Insight | null => {
  const worst = worstStep(analytics.questionStats);
  if (!worst || analytics.totalResponses < ENOUGH_FOR_INSIGHT) {
    return null;
  }
  const index = analytics.questionStats.indexOf(worst);
  return {
    index,
    text: `Step ${index + 1} loses the most people. ${countText(worst.left)} of the ${countText(worst.seen)} who saw it stopped there, ${percentOf(worst.left, worst.seen)}%.`,
  };
};

const whereTheyLeft = (analytics: SurveyAnalytics): string => {
  const { abandonedResponses, questionStats } = analytics;
  const worst = worstStep(questionStats);
  if (!worst || abandonedResponses === 1) {
    return ".";
  }
  const step = questionStats.indexOf(worst) + 1;
  return worst.left >= abandonedResponses
    ? `, all at step ${step}.`
    : `. ${countText(worst.left)} of them at step ${step}.`;
};

/** "11 left partway. 7 of them at step 1." */
export const leftSentence = (analytics: SurveyAnalytics): string | null => {
  const { abandonedResponses, inProgressResponses } = analytics;
  const sentences: string[] = [];
  if (abandonedResponses > 0) {
    sentences.push(
      `${countText(abandonedResponses)} left partway${whereTheyLeft(analytics)}`
    );
  }
  if (inProgressResponses > 0) {
    sentences.push(`${personWords(inProgressResponses)} still answering.`);
  }
  return sentences.length > 0 ? sentences.join(" ") : null;
};

export interface SparkDay {
  count: number;
  date: string;
  isRecent: boolean;
}

/** The last week is what people look for first, so it stands out. */
export const sparkDays = (
  days: SurveyAnalytics["responsesByDay"]
): SparkDay[] =>
  days.map(({ date, started }, index) => ({
    count: started,
    date,
    isRecent: index >= days.length - TREND_DAYS,
  }));
