"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ResultsPage } from "@/features/surveys/components/results/results-page";
import { ResultsSkeleton } from "@/features/surveys/components/results/results-skeleton";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";

interface DraftOrResultsProps {
  orgSlug: string;
  survey: FlowSurvey;
}

/** A draft nobody answered has no results, so its address leads to the questions. */
export function DraftOrResults({ orgSlug, survey }: DraftOrResultsProps) {
  const router = useRouter();
  const isUnansweredDraft =
    survey.status === "draft" && survey.responseCount === 0;
  const { edit } = surveyLinks(orgSlug, survey._id);

  useEffect(() => {
    if (isUnansweredDraft) {
      router.replace(edit);
    }
  }, [edit, isUnansweredDraft, router]);

  return isUnansweredDraft ? (
    <ResultsSkeleton orgSlug={orgSlug} />
  ) : (
    <ResultsPage orgSlug={orgSlug} survey={survey} />
  );
}
