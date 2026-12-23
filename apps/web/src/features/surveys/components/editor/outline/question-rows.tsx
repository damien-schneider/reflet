"use client";

import { SortableList } from "@/components/list/rows/sortable-list";
import { OutlineRow } from "@/features/surveys/components/editor/outline/outline-row";
import { useReorderSteps } from "@/features/surveys/hooks/editor/steps/use-step-actions";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import { withMoved } from "@/features/surveys/lib/flow/editing/order";
import { stepName } from "@/features/surveys/lib/flow/map/elements";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type { FlowStepRef, SurveyQuestion } from "@/store/surveys";

interface QuestionRowsProps {
  /** Words the title has to contain. Rows only move when all are there. */
  filter: string;
  model: FlowModel;
  selection: FlowStepRef | null;
}

interface RowItem {
  id: SurveyQuestion["_id"];
  name: string;
  number: number;
  question: SurveyQuestion;
}

export function QuestionRows({ filter, model, selection }: QuestionRowsProps) {
  const reorder = useReorderSteps(model.survey._id);
  const selectStep = useSelectStep();
  const ids = model.questions.map((question) => question._id);
  const canMove = model.survey.canEdit && filter === "" && ids.length > 1;
  const items = model.questions
    .map(
      (question, index): RowItem => ({
        id: question._id,
        name: stepName(question),
        number: index + 1,
        question,
      })
    )
    .filter(({ name }) => name.toLowerCase().includes(filter));

  const renderRow = ({ id, name, number }: RowItem) => (
    <OutlineRow
      badge={number}
      id={id}
      isSelected={selection?.kind === "question" && selection.questionId === id}
      issues={model.issuesByQuestion.get(id)}
      label={name}
      onMove={
        canMove
          ? (offset) => {
              const moved = withMoved(ids, id, offset);
              if (moved) {
                reorder(moved);
              }
            }
          : undefined
      }
      onSelect={() =>
        selectStep({ kind: "question", questionId: id }, { reveal: true })
      }
    />
  );

  return canMove ? (
    <SortableList
      handleClassName="start-0.5 top-2.5"
      items={items}
      noun="step"
      onReorder={reorder}
      renderItem={renderRow}
      spacing="tight"
    />
  ) : (
    <ol className="flex flex-col">
      {items.map((item) => (
        <li key={item.id}>{renderRow(item)}</li>
      ))}
    </ol>
  );
}
