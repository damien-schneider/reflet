"use client";

import { useBrowserValue } from "@/hooks/use-browser-value";
import { BASE_URL } from "@/lib/seo-config";

/** The page anyone can answer the survey on. */
export function useSurveyUrl(surveyId: string): string {
  const origin = useBrowserValue(() => window.location.origin, BASE_URL);
  return `${origin}/s/${surveyId}`;
}
