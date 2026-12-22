"use client";

import { useSyncExternalStore } from "react";
import { BASE_URL } from "@/lib/seo-config";

const subscribeToNothing = () => () => undefined;

/** The page anyone can answer the survey on. */
export function useSurveyUrl(surveyId: string): string {
  const origin = useSyncExternalStore(
    subscribeToNothing,
    () => window.location.origin,
    () => BASE_URL
  );
  return `${origin}/s/${surveyId}`;
}
