import type { Infer } from "convex/values";
import { v } from "convex/values";
import { firstOfLastUtcDays } from "../../../shared/utc_time";

export const surveyPeriodValidator = v.union(
  v.literal("7d"),
  v.literal("30d"),
  v.literal("90d"),
  v.literal("all")
);

export type SurveyPeriod = Infer<typeof surveyPeriodValidator>;

const DAYS_IN_PERIOD: Record<Exclude<SurveyPeriod, "all">, number> = {
  "30d": 30,
  "7d": 7,
  "90d": 90,
};

const TREND_DAYS_OF_ALL_TIME = 30;

export const trendDaysOf = (period: SurveyPeriod): number =>
  period === "all" ? TREND_DAYS_OF_ALL_TIME : DAYS_IN_PERIOD[period];

/** Midnight UTC on the period's first day; 0 for all time. */
export const startOfPeriod = (period: SurveyPeriod = "all"): number =>
  period === "all" ? 0 : firstOfLastUtcDays(DAYS_IN_PERIOD[period]);
