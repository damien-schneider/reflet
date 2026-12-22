"use client";

import { use } from "react";
import { DraftOrResults } from "@/features/surveys/components/results/draft-or-results";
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
      {(survey) => <DraftOrResults orgSlug={orgSlug} survey={survey} />}
    </SurveyGate>
  );
}
