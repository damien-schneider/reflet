"use client";

import { use } from "react";
import {
  ResponsesPage,
  ResponsesSkeleton,
} from "@/features/surveys/components/responses/responses-page";
import { SurveyGate } from "@/features/surveys/components/shell/survey-gate";

export default function SurveyResponsesPage({
  params,
}: {
  params: Promise<{ orgSlug: string; surveyId: string }>;
}) {
  const { orgSlug, surveyId } = use(params);
  return (
    <SurveyGate
      fallback={<ResponsesSkeleton orgSlug={orgSlug} />}
      orgSlug={orgSlug}
      surveyId={surveyId}
    >
      {(survey) => <ResponsesPage orgSlug={orgSlug} survey={survey} />}
    </SurveyGate>
  );
}
