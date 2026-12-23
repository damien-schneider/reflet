"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import {
  ArrowLeft,
  ArrowRight,
  DotsThree,
  PencilSimple,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { DeleteStageDialog } from "@/features/roadmap/components/stages/delete-stage-dialog";
import type { StageFormsState } from "@/features/roadmap/components/stages/stage-forms";
import { useStageActions } from "@/features/roadmap/hooks/use-stage-actions";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { shiftStage } from "@/features/roadmap/lib/stage-order";

interface LaneMenuProps {
  forms: StageFormsState;
  organizationId: Id<"organizations">;
  requestCount: number;
  stage: BoardStage;
  stages: readonly BoardStage[];
}

function LaneMenuItems({
  forms,
  onDelete,
  onShift,
  stage,
  stages,
}: Pick<LaneMenuProps, "forms" | "stage" | "stages"> & {
  onDelete: () => void;
  onShift: (direction: "left" | "right") => void;
}) {
  return (
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={() => forms.editing.open(stage)}>
        <PencilSimple aria-hidden="true" />
        Rename or change phase
      </DropdownMenuItem>
      {shiftStage(stages, stage._id, "left") ? (
        <DropdownMenuItem onClick={() => onShift("left")}>
          <ArrowLeft aria-hidden="true" />
          Move left
        </DropdownMenuItem>
      ) : null}
      {shiftStage(stages, stage._id, "right") ? (
        <DropdownMenuItem onClick={() => onShift("right")}>
          <ArrowRight aria-hidden="true" />
          Move right
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem onClick={() => forms.adding.open(stage)}>
        <Plus aria-hidden="true" />
        Add a stage after
      </DropdownMenuItem>
      {stages.length > 1 ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onDelete} tone="danger">
            <Trash aria-hidden="true" />
            Delete stage…
          </DropdownMenuItem>
        </>
      ) : null}
    </DropdownMenuContent>
  );
}

/** Everything an admin can change about one stage. */
export function LaneMenu({
  forms,
  organizationId,
  requestCount,
  stage,
  stages,
}: LaneMenuProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { remove, shift } = useStageActions(organizationId, stages);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={`Change the ${stage.name} stage`}
              iconOnly
              variant="ghost"
            >
              <DotsThree aria-hidden="true" weight="bold" />
            </Button>
          }
        />
        <LaneMenuItems
          forms={forms}
          onDelete={() => setIsDeleting(true)}
          onShift={(direction) => shift(stage, direction)}
          stage={stage}
          stages={stages}
        />
      </DropdownMenu>
      <DeleteStageDialog
        isOpen={isDeleting}
        onDelete={(moveToStatusId) => remove({ id: stage._id, moveToStatusId })}
        onOpenChange={setIsDeleting}
        requestCount={requestCount}
        stage={stage}
        stages={stages}
      />
    </>
  );
}
