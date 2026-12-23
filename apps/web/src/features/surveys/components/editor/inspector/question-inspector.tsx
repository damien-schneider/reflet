"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import type { FlowIssue } from "@reflet/survey-core";
import { takesAnswer } from "@reflet/survey-core";
import { AutosavedField } from "@/features/surveys/components/editor/fields/autosaved-field";
import { QuestionTypeFields } from "@/features/surveys/components/editor/fields/question/question-type-fields";
import { SelectField } from "@/features/surveys/components/editor/fields/select-field";
import { SwitchField } from "@/features/surveys/components/editor/fields/switch-field";
import { LogicSection } from "@/features/surveys/components/editor/logic/logic-section";
import type { QuestionPatch } from "@/features/surveys/hooks/editor/steps/use-update-question";
import { useUpdateQuestion } from "@/features/surveys/hooks/editor/steps/use-update-question";
import {
  getDefaultConfig,
  QUESTION_KINDS,
} from "@/features/surveys/lib/constants";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type { SurveyQuestion } from "@/store/surveys";

const KIND_OPTIONS = QUESTION_KINDS.map(({ label, type }) => ({
  label,
  value: type,
}));

interface QuestionInspectorProps {
  focusedRuleId?: string;
  isNew?: boolean;
  model: FlowModel;
  question: SurveyQuestion;
}

function StepIssues({ issues }: { issues: readonly FlowIssue[] }) {
  return issues.length > 0 ? (
    <ul className="flex flex-col gap-1">
      {issues.map(({ message, severity }) => (
        <li key={message}>
          <Text
            as="p"
            size="label"
            tone={severity === "error" ? "danger" : "warning"}
          >
            {message}
          </Text>
        </li>
      ))}
    </ul>
  ) : null;
}

export function QuestionInspector({
  focusedRuleId,
  isNew,
  model,
  question,
}: QuestionInspectorProps) {
  const updateQuestion = useUpdateQuestion(model.survey._id);
  const issues = model.issuesByQuestion.get(question._id) ?? [];
  const isStatement = !takesAnswer(question.type);
  const save = (patch: QuestionPatch) => updateQuestion(question._id, patch);

  return (
    <div className="flex flex-col gap-5">
      <StepIssues issues={issues.filter(({ ruleId }) => !ruleId)} />
      <AutosavedField
        isFresh={isNew}
        isMultiline
        label={isStatement ? "Message" : "Question"}
        onSave={(title) => save({ title })}
        saved={question.title}
      />
      <AutosavedField
        isMultiline
        isOptional
        label="Description"
        onSave={(description) => save({ description })}
        saved={question.description ?? ""}
      />
      <SelectField
        label="Kind"
        onChange={(type) =>
          save({
            config: getDefaultConfig(type, question.config?.choices),
            type,
          })
        }
        options={KIND_OPTIONS}
        value={question.type}
      />
      <QuestionTypeFields onSave={save} question={question} />
      {isStatement ? null : (
        <SwitchField
          checked={question.required}
          hint={
            question.required
              ? "People answer before they go on."
              : "People can go on without an answer."
          }
          label="Required"
          onCheckedChange={(required) => save({ required })}
        />
      )}
      <div className="border-line border-t pt-5">
        <LogicSection
          endings={model.endings}
          focusedRuleId={focusedRuleId}
          issues={issues}
          onSave={save}
          question={question}
          questions={model.questions}
        />
      </div>
    </div>
  );
}
