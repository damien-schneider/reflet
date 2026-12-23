"use client";

import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { QuestionDraft } from "@reflet/backend/convex/surveys/lib/ai_draft_schema";
import type { QuestionType } from "@reflet/survey-core";
import { takesAnswer } from "@reflet/survey-core";
import type { KeyboardEvent } from "react";
import { useId, useState } from "react";
import { DescribeSteps } from "@/features/surveys/components/editor/add-step/describe-steps";
import type { InsertAnchor } from "@/features/surveys/hooks/editor/steps/use-step-actions";
import { useInsertSteps } from "@/features/surveys/hooks/editor/steps/use-step-actions";
import {
  getDefaultConfig,
  getDefaultTitle,
  QUESTION_KINDS,
} from "@/features/surveys/lib/constants";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { QUESTION_TYPE_ICONS } from "@/features/surveys/lib/question-type-icons";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import type { QuestionId } from "@/store/surveys";

const draftOf = (type: QuestionType): QuestionDraft => ({
  config: getDefaultConfig(type),
  required: takesAnswer(type) && type !== "text",
  title: getDefaultTitle(type),
  type,
});

/** The rows are one stop for Tab; the arrow keys move between them. */
const moveFocus = (event: KeyboardEvent<HTMLButtonElement>) => {
  const list = event.currentTarget.closest("ul");
  const rows = [...(list?.querySelectorAll("button") ?? [])];
  const current = rows.indexOf(event.currentTarget);
  const last = rows.length - 1;
  const destinations: Record<string, number> = {
    ArrowDown: current === last ? 0 : current + 1,
    ArrowUp: current === 0 ? last : current - 1,
    End: last,
    Home: 0,
  };
  const destination = destinations[event.key];
  if (destination !== undefined) {
    event.preventDefault();
    rows[destination]?.focus();
  }
};

interface AddStepPickerProps {
  anchor: InsertAnchor;
  /** Whether the popover around it is open. */
  isOpen?: boolean;
  onInserted: (firstQuestionId: QuestionId) => void;
  survey: FlowSurvey;
}

/** Pick a kind and it is there, ready to be reworded. Or say it in a sentence. */
export function AddStepPicker({
  anchor,
  isOpen,
  onInserted,
  survey,
}: AddStepPickerProps) {
  const insertSteps = useInsertSteps(survey._id);
  const leaveSignal = useLeaveSignal(isOpen);
  const headingId = useId();
  const [pendingType, setPendingType] = useState<QuestionType | null>(null);
  const [activeType, setActiveType] = useState<QuestionType>(
    QUESTION_KINDS[0].type
  );

  const insert = async (drafts: QuestionDraft[]) => {
    const signal = leaveSignal();
    const [questionId] = await insertSteps(anchor, drafts);
    if (questionId && !signal.aborted) {
      onInserted(questionId);
    }
  };
  const insertType = async (type: QuestionType) => {
    setPendingType(type);
    await insert([draftOf(type)]);
    setPendingType(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="px-2">
        <Heading id={headingId} level={2} size="heading-4">
          Add a question
        </Heading>
      </div>
      <ul aria-labelledby={headingId} className="flex flex-col">
        {QUESTION_KINDS.map(({ hint, label, type }) => {
          const KindIcon = QUESTION_TYPE_ICONS[type];
          return (
            <li key={type}>
              <button
                className="hover:bg-hover flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-start transition-colors duration-(--duration-fast) motion-reduce:transition-none"
                disabled={pendingType !== null}
                onClick={() => insertType(type)}
                onFocus={() => setActiveType(type)}
                onKeyDown={moveFocus}
                tabIndex={type === activeType ? 0 : -1}
                type="button"
              >
                {type === pendingType ? (
                  <Spinner className="size-4 shrink-0" size="xs" />
                ) : (
                  <KindIcon
                    aria-hidden="true"
                    className="text-muted-foreground size-4 shrink-0"
                  />
                )}
                <Text as="span" className="shrink-0" tone="foreground">
                  {label}
                </Text>
                <Text
                  as="span"
                  className="ms-auto truncate"
                  size="label"
                  tone="muted"
                >
                  {hint}
                </Text>
              </button>
            </li>
          );
        })}
      </ul>
      <DescribeSteps
        isOpen={isOpen}
        onDrafted={insert}
        organizationId={survey.organizationId}
      />
    </div>
  );
}
