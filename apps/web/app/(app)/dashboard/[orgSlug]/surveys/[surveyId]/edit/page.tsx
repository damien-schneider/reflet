"use client";

import { use } from "react";
import { EditorSkeleton } from "@/features/surveys/components/editor/editor-skeleton";
import { SurveyEditor } from "@/features/surveys/components/editor/survey-editor";
import { SurveyGate } from "@/features/surveys/components/shell/survey-gate";

export default function SurveyEditPage({
  params,
}: {
  params: Promise<{ orgSlug: string; surveyId: string }>;
}) {
  const { orgSlug, surveyId } = use(params);
  return (
    <SurveyGate
      fallback={<EditorSkeleton orgSlug={orgSlug} />}
      orgSlug={orgSlug}
      surveyId={surveyId}
    >
      {(survey) => (
        <SurveyEditor key={survey._id} orgSlug={orgSlug} survey={survey} />
      )}
    </SurveyGate>
  );
}
