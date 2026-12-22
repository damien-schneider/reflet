"use client";

import type { QuestionConfig } from "@reflet/survey-core";
import { textMaxChars } from "@reflet/survey-core";
import { AutosavedField } from "@/features/surveys/components/editor/fields/autosaved-field";
import { CharacterLimitField } from "@/features/surveys/components/editor/fields/question/character-limit-field";
import { ChoicesEditor } from "@/features/surveys/components/editor/fields/question/choices-editor";
import { RatingScaleFields } from "@/features/surveys/components/editor/fields/question/rating-scale-fields";
import type { QuestionPatch } from "@/features/surveys/hooks/editor/steps/use-update-question";
import type { SurveyQuestion } from "@/store/surveys";

interface QuestionTypeFieldsProps {
  onSave: (patch: QuestionPatch) => void;
  question: SurveyQuestion;
}

interface ConfigFieldsProps {
  config: QuestionConfig | undefined;
  onSave: (changes: QuestionConfig) => void;
}

function ScaleEndFields({ config, onSave }: ConfigFieldsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <AutosavedField
        label="Lowest means"
        onSave={(minLabel) => onSave({ minLabel })}
        saved={config?.minLabel ?? ""}
      />
      <AutosavedField
        label="Highest means"
        onSave={(maxLabel) => onSave({ maxLabel })}
        saved={config?.maxLabel ?? ""}
      />
    </div>
  );
}

function TextFields({ config, onSave }: ConfigFieldsProps) {
  return (
    <>
      <AutosavedField
        isOptional
        label="Hint in the empty field"
        onSave={(placeholder) => onSave({ placeholder })}
        saved={config?.placeholder ?? ""}
      />
      <CharacterLimitField
        onSave={(maxLength) => onSave({ maxLength })}
        saved={textMaxChars(config)}
      />
    </>
  );
}

function StatementFields({ config, onSave }: ConfigFieldsProps) {
  return (
    <>
      <AutosavedField
        label="Button"
        onSave={(buttonLabel) => onSave({ buttonLabel })}
        saved={config?.buttonLabel ?? ""}
      />
      <AutosavedField
        isOptional
        label="Button link"
        onSave={(url) => onSave({ buttonUrl: url.trim() || undefined })}
        placeholder="https://"
        saved={config?.buttonUrl ?? ""}
      />
    </>
  );
}

/** A renamed option keeps the jumps that were made for it. */
const followRename = (
  question: SurveyQuestion,
  renamed: { from: string; to: string } | undefined
): Pick<QuestionPatch, "logic"> =>
  renamed && question.logic
    ? {
        logic: question.logic.map((rule) =>
          rule.value === renamed.from ? { ...rule, value: renamed.to } : rule
        ),
      }
    : {};

/** What each kind of question can be told, and nothing it can't. */
export function QuestionTypeFields({
  onSave,
  question,
}: QuestionTypeFieldsProps) {
  const { config } = question;
  const saveConfig = (changes: QuestionConfig) =>
    onSave({ config: { ...config, ...changes } });
  const props = { config, onSave: saveConfig };

  switch (question.type) {
    case "rating":
      return (
        <>
          <RatingScaleFields {...props} />
          <ScaleEndFields {...props} />
        </>
      );
    case "nps":
      return <ScaleEndFields {...props} />;
    case "single_choice":
    case "multiple_choice":
      return (
        <ChoicesEditor
          allowOther={config?.allowOther ?? false}
          choices={config?.choices ?? []}
          onAllowOtherChange={(allowOther) => saveConfig({ allowOther })}
          onChoicesChange={(choices, renamed) =>
            onSave({
              config: { ...config, choices },
              ...followRename(question, renamed),
            })
          }
        />
      );
    case "text":
      return <TextFields {...props} />;
    case "statement":
      return <StatementFields {...props} />;
    default:
      return null;
  }
}
