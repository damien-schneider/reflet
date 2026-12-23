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
  ArrowCounterClockwise,
  CheckCircle,
  DotsThree,
  PencilSimple,
  Trash,
} from "@phosphor-icons/react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { MilestoneFormDialog } from "@/features/roadmap/components/milestones/milestone-form-dialog";
import type { MilestoneActions } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import { horizonOf } from "@/features/roadmap/lib/milestones/milestone-time";

interface MilestoneMenuProps {
  actions: MilestoneActions;
  milestone: BoardMilestone;
}

export function MilestoneMenu({ actions, milestone }: MilestoneMenuProps) {
  const [dialog, setDialog] = useState<"delete" | "edit" | null>(null);
  const { description, isPublic, name, status, targetDate } = milestone;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={`Change ${name}`}
              iconOnly
              size="xs"
              variant="ghost"
            >
              <DotsThree aria-hidden="true" weight="bold" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <PencilSimple aria-hidden="true" />
            Edit
          </DropdownMenuItem>
          {status === "completed" ? (
            <DropdownMenuItem onClick={() => actions.reopen(milestone)}>
              <ArrowCounterClockwise aria-hidden="true" />
              Open again
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => actions.ship(milestone)}>
              <CheckCircle aria-hidden="true" />
              Mark as shipped
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setDialog("delete")} tone="danger">
            <Trash aria-hidden="true" />
            Delete…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <MilestoneFormDialog
        initial={{
          description: description ?? "",
          horizon: horizonOf(milestone),
          isPublic,
          name,
          targetDate: targetDate ?? null,
        }}
        isOpen={dialog === "edit"}
        onOpenChange={(isOpen) => setDialog(isOpen ? "edit" : null)}
        onSave={(draft) => actions.edit(milestone, draft)}
        submitLabel="Save"
        title={`Edit ${name}`}
      />
      <DestructiveConfirmDialog
        confirmLabel="Delete milestone"
        description="Its requests stay on the board, in the stage they are in. You can’t undo this."
        onConfirm={() => actions.remove(milestone)}
        onOpenChange={(isOpen) => setDialog(isOpen ? "delete" : null)}
        open={dialog === "delete"}
        title={`Delete ${name}?`}
      />
    </>
  );
}
