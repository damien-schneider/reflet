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
import { StageFormDialog } from "@/features/roadmap/components/stages/stage-form-dialog";
import { useStageActions } from "@/features/roadmap/hooks/use-stage-actions";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { shiftStage } from "@/features/roadmap/lib/stage-order";

type OpenDialog = "add" | "delete" | "edit" | null;

interface LaneMenuProps {
  organizationId: Id<"organizations">;
  requestCount: number;
  stage: BoardStage;
  stages: readonly BoardStage[];
}

function LaneMenuItems({
  onOpen,
  onShift,
  stage,
  stages,
}: Pick<LaneMenuProps, "stage" | "stages"> & {
  onOpen: (dialog: OpenDialog) => void;
  onShift: (direction: "left" | "right") => void;
}) {
  return (
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={() => onOpen("edit")}>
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
      <DropdownMenuItem onClick={() => onOpen("add")}>
        <Plus aria-hidden="true" />
        Add a stage after
      </DropdownMenuItem>
      {stages.length > 1 ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onOpen("delete")} tone="danger">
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
  organizationId,
  requestCount,
  stage,
  stages,
}: LaneMenuProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { add, edit, remove, shift } = useStageActions(organizationId, stages);
  const dialogProps = (name: OpenDialog) => ({
    isOpen: dialog === name,
    onOpenChange: (isOpen: boolean) => setDialog(isOpen ? name : null),
  });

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
          onOpen={setDialog}
          onShift={(direction) => shift(stage, direction)}
          stage={stage}
          stages={stages}
        />
      </DropdownMenu>
      <StageFormDialog
        {...dialogProps("edit")}
        initial={{ name: stage.name, semanticStatus: stage.semanticStatus }}
        onSave={(draft) => edit(stage, draft)}
        requestCount={requestCount}
        submitLabel="Save"
        title={`Change “${stage.name}”`}
      />
      <StageFormDialog
        {...dialogProps("add")}
        initial={{ name: "", semanticStatus: stage.semanticStatus }}
        onSave={(draft) => add(draft, stage)}
        submitLabel="Add stage"
        title={`Add a stage after “${stage.name}”`}
      />
      <DeleteStageDialog
        {...dialogProps("delete")}
        onDelete={(moveToStatusId) => remove({ id: stage._id, moveToStatusId })}
        requestCount={requestCount}
        stage={stage}
        stages={stages}
      />
    </>
  );
}
