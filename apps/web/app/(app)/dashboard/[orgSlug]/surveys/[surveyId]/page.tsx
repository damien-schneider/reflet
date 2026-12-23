"use client";

import { use } from "react";
import { ResultsPage } from "@/features/surveys/components/results/results-page";
import { ResultsSkeleton } from "@/features/surveys/components/results/results-skeleton";
import { SurveyGate } from "@/features/surveys/components/shell/survey-gate";

export default function SurveyResultsPage({
  params,
}: {
  params: Promise<{ orgSlug: string; surveyId: string }>;
}) {
  const { orgSlug, surveyId } = use(params);
  return (
    <SurveyGate
      fallback={<ResultsSkeleton orgSlug={orgSlug} />}
      orgSlug={orgSlug}
      surveyId={surveyId}
    >
      {(survey) => <ResultsPage orgSlug={orgSlug} survey={survey} />}
    </SurveyGate>
  );
}
