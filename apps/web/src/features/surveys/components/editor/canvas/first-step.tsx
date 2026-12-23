"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { AddStepPicker } from "@/features/surveys/components/editor/add-step/add-step-picker";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

/** An empty map says nothing, so the first question is offered in its place. */
export function FirstStep({ survey }: { survey: FlowSurvey }) {
  const selectStep = useSelectStep();
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-6">
      {survey.canEdit ? (
        <div className="border-line bg-card w-88 max-w-full rounded-xl border px-2 py-4">
          <AddStepPicker
            anchor={{ after: undefined }}
            onInserted={(questionId) =>
              selectStep(
                { isNew: true, kind: "question", questionId },
                { reveal: true }
              )
            }
            survey={survey}
          />
        </div>
      ) : (
        <Text as="p" tone="muted">
          This survey has no questions yet.
        </Text>
      )}
    </div>
  );
}
