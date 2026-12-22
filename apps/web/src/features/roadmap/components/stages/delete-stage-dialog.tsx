"use client";

import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ctrl-ui/react/ui/alert-dialog";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { StageSelect } from "@/features/roadmap/components/stages/stage-select";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { closestStage } from "@/features/roadmap/lib/stage-order";
import { convexErrorMessage } from "@/lib/convex-error-message";

function describe(requestCount: number): string {
  if (requestCount === 0) {
    return "The stage is empty. You can’t undo this.";
  }
  return requestCount === 1
    ? "Its request moves to the stage you pick. You can’t undo this."
    : `Its ${requestCount} requests move to the stage you pick. You can’t undo this.`;
}

interface DeleteStageDialogProps {
  isOpen: boolean;
  onDelete: (moveToStatusId: Id<"organizationStatuses">) => Promise<unknown>;
  onOpenChange: (isOpen: boolean) => void;
  /** In the stage right now, whatever the filters hide. */
  requestCount: number;
  stage: BoardStage;
  stages: readonly BoardStage[];
}

export function DeleteStageDialog({
  isOpen,
  onDelete,
  onOpenChange,
  requestCount,
  stage,
  stages,
}: DeleteStageDialogProps) {
  const [picked, setPicked] = useState<BoardStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const destination = picked ?? closestStage(stages, stage._id);

  const handleDelete = async () => {
    if (!destination) {
      return;
    }
    setIsDeleting(true);
    try {
      await onDelete(destination._id);
      onOpenChange(false);
    } catch (cause) {
      setError(
        convexErrorMessage(cause, `Couldn’t delete “${stage.name}”. Try again.`)
      );
    }
    setIsDeleting(false);
  };

  return (
    <AlertDialog onOpenChange={onOpenChange} open={isOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{stage.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {describe(requestCount)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {requestCount > 0 && destination ? (
          <AlertDialogBody>
            <StageSelect
              label="Move its requests to"
              onChange={setPicked}
              stages={stages.filter(({ _id }) => _id !== stage._id)}
              value={destination}
            />
          </AlertDialogBody>
        ) : null}
        {error ? (
          <AlertDialogBody>
            <Text as="p" role="alert" size="label" tone="danger">
              {error}
            </Text>
          </AlertDialogBody>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <Button
            disabled={isDeleting || !destination}
            onClick={handleDelete}
            tone="danger"
            variant="surface"
          >
            {isDeleting ? "Deleting…" : "Delete stage"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
