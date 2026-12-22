"use client";

import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretRight, Plus } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { FlowGlyph } from "@/features/surveys/components/create/flow-glyph";
import { SURVEY_TEMPLATES } from "@/features/surveys/lib/templates/survey-templates";
import type { SurveyTemplate } from "@/features/surveys/lib/templates/template-draft";

export const BLANK_KEY = "blank";

const sizeWords = ({ questions }: SurveyTemplate): string => {
  const branches = questions.reduce(
    (total, question) => total + (question.logic?.length ?? 0),
    0
  );
  const parts = [
    `${questions.length} ${questions.length === 1 ? "question" : "questions"}`,
  ];
  if (branches > 0) {
    parts.push(`${branches} ${branches === 1 ? "branch" : "branches"}`);
  }
  return parts.join(" · ");
};

interface StartRowProps {
  description: string;
  glyph: ReactNode;
  isDisabled: boolean;
  isPending: boolean;
  onPick: () => void;
  size?: string;
  title: string;
}

function StartRow({
  description,
  glyph,
  isDisabled,
  isPending,
  onPick,
  size,
  title,
}: StartRowProps) {
  return (
    <li className="border-line before:bg-hover has-focus-visible:before:outline-ring relative isolate flex items-center gap-4 border-t py-3 before:absolute before:-inset-x-3 before:inset-y-0 before:-z-1 before:rounded-md before:opacity-0 before:transition-opacity before:duration-(--duration-fast) hover:before:opacity-100 has-focus-visible:before:opacity-100 has-focus-visible:before:outline-2">
      <span className="flex h-9 w-18 shrink-0 items-center">{glyph}</span>
      <div className="flex min-w-0 flex-1 flex-col">
        <button
          className="text-start outline-none after:absolute after:inset-0"
          disabled={isDisabled}
          onClick={onPick}
          type="button"
        >
          <Text as="span" tone="foreground" weight="medium">
            {title}
          </Text>
        </button>
        <Text as="p" className="line-clamp-2" size="label" tone="muted">
          {description}
        </Text>
      </div>
      {size ? (
        <Text
          as="span"
          className="shrink-0 max-sm:hidden"
          numeric
          size="label"
          tone="muted"
        >
          {size}
        </Text>
      ) : null}
      <span className="text-faint flex size-4 shrink-0 items-center justify-center">
        {isPending ? (
          <Spinner size="xs" />
        ) : (
          <CaretRight aria-hidden="true" className="size-3.5" />
        )}
      </span>
    </li>
  );
}

interface TemplateRowsProps {
  onPickBlank: () => void;
  onPickTemplate: (template: SurveyTemplate) => void;
  pendingKey: string | null;
}

/** Proven surveys with their shape drawn, and a blank one for people who know. */
export function TemplateRows({
  onPickBlank,
  onPickTemplate,
  pendingKey,
}: TemplateRowsProps) {
  const isDisabled = pendingKey !== null;
  return (
    <ul aria-label="Start from" className="flex flex-col">
      {SURVEY_TEMPLATES.map((template) => (
        <StartRow
          description={template.description}
          glyph={
            <FlowGlyph
              endings={template.endings}
              questions={template.questions}
            />
          }
          isDisabled={isDisabled}
          isPending={pendingKey === template.id}
          key={template.id}
          onPick={() => onPickTemplate(template)}
          size={sizeWords(template)}
          title={template.name}
        />
      ))}
      <StartRow
        description="Write your own questions, one step at a time."
        glyph={
          <Plus aria-hidden="true" className="text-muted-foreground size-4" />
        }
        isDisabled={isDisabled}
        isPending={pendingKey === BLANK_KEY}
        onPick={onPickBlank}
        title="Blank survey"
      />
    </ul>
  );
}
