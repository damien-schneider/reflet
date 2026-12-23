"use client";

import { RecordDialog } from "@/components/ui/form/record-dialog";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { StageForm } from "@/features/roadmap/components/stages/stage-form-dialog";
import { useStageActions } from "@/features/roadmap/hooks/use-stage-actions";
import type { BoardStage, Lane } from "@/features/roadmap/lib/board";
import type { OpenRecord } from "@/hooks/use-open-record";
import { useOpenRecord } from "@/hooks/use-open-record";

/** What a lane opens: its own form, or the one of a new stage after it. */
export interface StageFormsState {
  adding: OpenRecord<BoardStage>;
  editing: OpenRecord<BoardStage>;
}

export const useStageForms = (
  stages: readonly BoardStage[]
): StageFormsState => ({
  adding: useOpenRecord(stages),
  editing: useOpenRecord(stages),
});

const countIn = (lanes: readonly Lane[], { _id }: BoardStage): number => {
  const lane = lanes.find(({ stage }) => stage._id === _id);
  return lane ? lane.requests.length + lane.hiddenCount : 0;
};

interface StageFormsProps {
  access: BoardAccess;
  forms: StageFormsState;
  lanes: readonly Lane[];
}

/** The board owns the forms, so they outlive the lane they were opened from. */
export function StageForms({ access, forms, lanes }: StageFormsProps) {
  const { adding, editing } = forms;
  const { add, edit } = useStageActions(access.organizationId, access.stages);

  return (
    <>
      <RecordDialog opened={editing} title={({ name }) => `Change “${name}”`}>
        {(stage) => (
          <StageForm
            initial={{ name: stage.name, semanticStatus: stage.semanticStatus }}
            onClose={() => editing.onOpenChange(false)}
            onSave={(draft) => edit(stage, draft)}
            requestCount={countIn(lanes, stage)}
            submitLabel="Save"
          />
        )}
      </RecordDialog>
      <RecordDialog
        opened={adding}
        title={({ name }) => `Add a stage after “${name}”`}
      >
        {(stage) => (
          <StageForm
            initial={{ name: "", semanticStatus: stage.semanticStatus }}
            onClose={() => adding.onOpenChange(false)}
            onSave={(draft) => add(draft, stage)}
            submitLabel="Add stage"
          />
        )}
      </RecordDialog>
    </>
  );
}
