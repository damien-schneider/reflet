import type { SurveyAnalytics } from "@/features/surveys/lib/results/analytics-types";

const PERCENT = 100;
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const MIN_PREVIOUS_WEEK = 5;

export const countWords = (count: number): string => count.toLocaleString("en");

/** "1 person", "46 people". */
export const personWords = (count: number): string =>
  `${countWords(count)} ${count === 1 ? "person" : "people"}`;

export const percentOf = (count: number, total: number): number =>
  total > 0 ? Math.round((count / total) * PERCENT) : 0;

export const percentWords = (count: number, total: number): string =>
  `${percentOf(count, total)}%`;

export const averageWords = (average: number): string => average.toFixed(1);

/** "+28", "−12", "0": a score that can go below zero always wears its sign. */
export const signedWords = (score: number): string => {
  if (score === 0) {
    return "0";
  }
  return score > 0 ? `+${score}` : `−${Math.abs(score)}`;
};

/** "41s", "1m 12s", "2h 5m". */
export const formatTimeTaken = (durationMs: number): string => {
  const totalSeconds = Math.round(durationMs / MS_PER_SECOND);
  if (totalSeconds < SECONDS_PER_MINUTE) {
    return `${totalSeconds}s`;
  }
  const totalMinutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  if (totalMinutes < MINUTES_PER_HOUR) {
    const seconds = totalSeconds % SECONDS_PER_MINUTE;
    return seconds === 0 ? `${totalMinutes}m` : `${totalMinutes}m ${seconds}s`;
  }
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
};

/** Percent change of the last 7 days against the 7 before; `null` when that week is too small to compare. */
export const weekChange = (
  weeks: SurveyAnalytics["weekOverWeek"]
): number | null =>
  weeks === null || weeks.previous7Days < MIN_PREVIOUS_WEEK
    ? null
    : Math.round(
        ((weeks.last7Days - weeks.previous7Days) / weeks.previous7Days) *
          PERCENT
      );

/** "a, b or c". */
export const orWords = (items: readonly string[]): string =>
  new Intl.ListFormat("en-GB", { type: "disjunction" }).format(items);
