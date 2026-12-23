"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import type { SurveyEnding } from "@reflet/survey-core";
import { AutosavedField } from "@/features/surveys/components/editor/fields/autosaved-field";
import { useSaveEndings } from "@/features/surveys/hooks/editor/steps/use-save-endings";
import type { FlowModel } from "@/features/surveys/lib/flow/model";

interface EndingInspectorProps {
  ending: SurveyEnding;
  model: FlowModel;
}

export function EndingInspector({ ending, model }: EndingInspectorProps) {
  const saveEndings = useSaveEndings(model.survey._id);
  const save = (changes: Partial<Omit<SurveyEnding, "id">>) =>
    saveEndings(
      model.endings.map((candidate) =>
        candidate.id === ending.id ? { ...candidate, ...changes } : candidate
      )
    );

  return (
    <div className="flex flex-col gap-5">
      <AutosavedField
        label="Title"
        onSave={(title) => save({ title })}
        saved={ending.title}
      />
      <AutosavedField
        isMultiline
        isOptional
        label="Message"
        onSave={(description) => save({ description })}
        saved={ending.description ?? ""}
      />
      <AutosavedField
        isOptional
        label="Button"
        onSave={(text) => save({ buttonLabel: text.trim() || undefined })}
        placeholder="Back to the app"
        saved={ending.buttonLabel ?? ""}
      />
      <AutosavedField
        isOptional
        label="Button link"
        onSave={(url) => save({ buttonUrl: url.trim() || undefined })}
        placeholder="https://"
        saved={ending.buttonUrl ?? ""}
      />
      {model.endings.length === 1 ? (
        <Text as="p" size="label" tone="muted">
          Every survey needs at least one ending, so this one stays.
        </Text>
      ) : null}
    </div>
  );
}
