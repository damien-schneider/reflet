"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { ArrowDown, ArrowUp, DotsThree, Trash } from "@phosphor-icons/react";
import type { StepDeletion } from "@/features/surveys/hooks/editor/steps/use-delete-step";
import { useReorderSteps } from "@/features/surveys/hooks/editor/steps/use-step-actions";
import { withMoved } from "@/features/surveys/lib/flow/editing/order";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type { FlowStepRef, QuestionId } from "@/store/surveys";

interface StepMenuProps {
  deletion: StepDeletion;
  model: FlowModel;
  step: Exclude<FlowStepRef, { kind: "start" }>;
}

function MoveItems({
  model,
  questionId,
}: {
  model: FlowModel;
  questionId: QuestionId;
}) {
  const reorder = useReorderSteps(model.survey._id);
  const ids = model.questions.map((question) => question._id);
  const earlier = withMoved(ids, questionId, -1);
  const later = withMoved(ids, questionId, 1);

  return (
    <>
      <DropdownMenuItem
        disabled={!earlier}
        onClick={() => (earlier ? reorder(earlier) : undefined)}
      >
        <ArrowUp aria-hidden="true" />
        Move earlier
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={!later}
        onClick={() => (later ? reorder(later) : undefined)}
      >
        <ArrowDown aria-hidden="true" />
        Move later
      </DropdownMenuItem>
      <DropdownMenuSeparator />
    </>
  );
}

export function StepMenu({ deletion, model, step }: StepMenuProps) {
  const isLastEnding = step.kind === "ending" && model.endings.length === 1;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="More for this step"
            iconOnly
            size="sm"
            variant="ghost"
          >
            <DotsThree aria-hidden="true" weight="bold" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="min-w-44">
        {step.kind === "question" ? (
          <MoveItems model={model} questionId={step.questionId} />
        ) : null}
        <DropdownMenuItem
          disabled={isLastEnding}
          onClick={() => deletion.request(step)}
          tone="danger"
        >
          <Trash aria-hidden="true" />
          {step.kind === "question" ? "Delete step" : "Delete ending"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
