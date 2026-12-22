"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Plus } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { StageFormDialog } from "@/features/roadmap/components/stages/stage-form-dialog";
import { useStageActions } from "@/features/roadmap/hooks/use-stage-actions";
import type { BoardStage } from "@/features/roadmap/lib/board";

interface AddStageProps {
  organizationId: Id<"organizations">;
  stages: readonly BoardStage[];
}

/** The end of the board, where a new stage would be. */
export function AddStage({ organizationId, stages }: AddStageProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { add } = useStageActions(organizationId, stages);
  return (
    <div className="shrink-0 snap-end">
      <Button onClick={() => setIsOpen(true)} variant="ghost">
        <Plus aria-hidden="true" />
        Add stage
      </Button>
      <StageFormDialog
        initial={{ name: "", semanticStatus: "planned" }}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        onSave={(draft) => add(draft)}
        submitLabel="Add stage"
        title="Add a stage"
      />
    </div>
  );
}
