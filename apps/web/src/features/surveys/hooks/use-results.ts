"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import type {
  ResultsPeriod,
  SurveyAnalytics,
} from "@/features/surveys/lib/results/analytics-types";
import { PERIOD_OPTIONS } from "@/features/surveys/lib/results/analytics-types";

const DEFAULT_PERIOD: ResultsPeriod = "all";

const readPeriod = (value: string | null): ResultsPeriod =>
  PERIOD_OPTIONS.find((option) => option.value === value)?.value ??
  DEFAULT_PERIOD;

export interface Results {
  /** The last results stay on screen while another period loads. */
  analytics: SurveyAnalytics | undefined;
  isRefreshing: boolean;
  period: ResultsPeriod;
  setPeriod: (period: ResultsPeriod) => void;
}

/** The results of a survey for the period in the address. */
export function useResults(surveyId: Id<"surveys">): Results {
  const pathname = usePathname();
  const period = readPeriod(useSearchParams().get("period"));
  const fresh = useQuery(api.surveys.analytics.getAnalytics, {
    period,
    surveyId,
  });
  const [shown, setShown] = useState(fresh);
  if (fresh !== undefined && fresh !== shown) {
    setShown(fresh);
  }

  return {
    analytics: fresh ?? shown,
    isRefreshing: fresh === undefined && shown !== undefined,
    period,
    setPeriod: (next) =>
      window.history.replaceState(
        null,
        "",
        next === DEFAULT_PERIOD ? pathname : `${pathname}?period=${next}`
      ),
  };
}
