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
import type { MilestoneActions } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import type { BoardMilestone } from "@/features/roadmap/lib/board";

interface MilestoneMenuProps {
  actions: MilestoneActions;
  milestone: BoardMilestone;
  onEdit: (milestone: BoardMilestone) => void;
}

export function MilestoneMenu({
  actions,
  milestone,
  onEdit,
}: MilestoneMenuProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { name, status } = milestone;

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
          <DropdownMenuItem onClick={() => onEdit(milestone)}>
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
          <DropdownMenuItem onClick={() => setIsDeleting(true)} tone="danger">
            <Trash aria-hidden="true" />
            Delete…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DestructiveConfirmDialog
        confirmLabel="Delete milestone"
        description="Its requests stay on the board, in the stage they are in. You can’t undo this."
        onConfirm={() => actions.remove(milestone)}
        onOpenChange={setIsDeleting}
        open={isDeleting}
        title={`Delete ${name}?`}
      />
    </>
  );
}
