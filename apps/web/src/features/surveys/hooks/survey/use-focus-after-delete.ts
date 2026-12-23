"use client";

import { useEffect, useRef } from "react";
import type {
  SurveyActions,
  SurveyRef,
} from "@/features/surveys/hooks/survey/use-survey-actions";

const linksIn = (list: HTMLElement | null): HTMLElement[] =>
  Array.from(list?.querySelectorAll<HTMLElement>("[data-survey-link]") ?? []);

/**
 * A deleted row takes the focus with it, and Tab would start over at the top of
 * the page. The row that comes into its place takes the focus, or the list when
 * none is left.
 */
export function useFocusAfterDelete(
  surveys: readonly Pick<SurveyRef, "_id">[] | undefined,
  actions: SurveyActions
) {
  const listRef = useRef<HTMLDivElement>(null);
  const deleted = useRef<{ id: string; index: number } | null>(null);

  useEffect(() => {
    const gone = deleted.current;
    if (!gone || surveys?.some(({ _id }) => _id === gone.id)) {
      return;
    }
    deleted.current = null;
    if (document.activeElement === document.body) {
      const left = linksIn(listRef.current);
      const next = left[Math.min(gone.index, left.length - 1)];
      (next ?? listRef.current)?.focus({ preventScroll: true });
    }
  }, [surveys]);

  const remove = (survey: SurveyRef) => {
    const id = survey._id;
    const index = linksIn(listRef.current).findIndex(
      ({ dataset }) => dataset.surveyLink === id
    );
    deleted.current = { id, index };
    return actions.remove(survey);
  };

  return { actions: { ...actions, remove }, listRef };
}
