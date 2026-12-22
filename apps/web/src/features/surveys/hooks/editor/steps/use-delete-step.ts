import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import { useSaveEndings } from "@/features/surveys/hooks/editor/steps/use-save-endings";
import {
  useInsertSteps,
  useRemoveStep,
} from "@/features/surveys/hooks/editor/steps/use-step-actions";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import type { Deletion } from "@/features/surveys/lib/flow/editing/deletion";
import {
  endingDeletion,
  questionDeletion,
} from "@/features/surveys/lib/flow/editing/deletion";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type { FlowStepRef } from "@/store/surveys";

export interface StepDeletion {
  cancel: () => void;
  confirm: () => void;
  /** Waits for a yes, because something goes that can't come back. */
  pending: Deletion | null;
  request: (step: FlowStepRef) => void;
}

/** Deletes at once and offers a way back, or asks first when there is none. */
export function useDeleteStep(model: FlowModel): StepDeletion {
  const surveyId = model.survey._id;
  const removeStep = useRemoveStep();
  const insertSteps = useInsertSteps(surveyId);
  const saveEndings = useSaveEndings(surveyId);
  const selectStep = useSelectStep();
  const [pending, setPending] = useState<Deletion | null>(null);

  const undo = async (deletion: Deletion) => {
    if (deletion.kind === "ending") {
      await saveEndings(deletion.previous);
      return;
    }
    const { anchor, draft } = deletion.restore;
    const [questionId] = await insertSteps(anchor, [draft]);
    if (questionId) {
      selectStep({ kind: "question", questionId }, { reveal: true });
    }
  };

  const run = async (deletion: Deletion) => {
    selectStep(null);
    const isDeleted =
      deletion.kind === "ending"
        ? await saveEndings(deletion.endings)
        : await removeStep(deletion.questionId);
    if (isDeleted && deletion.warning === null) {
      showUndoToast({
        message: `“${deletion.name}” is deleted.`,
        onUndo: () => undo(deletion),
      });
    }
  };

  const request = (step: FlowStepRef) => {
    if (step.kind === "start") {
      return;
    }
    const deletion =
      step.kind === "ending"
        ? endingDeletion(model, step.endingId)
        : questionDeletion(model, step.questionId);
    if (deletion?.warning) {
      setPending(deletion);
    } else if (deletion) {
      run(deletion);
    }
  };

  return {
    cancel: () => setPending(null),
    confirm: () => {
      if (pending) {
        run(pending);
      }
      setPending(null);
    },
    pending,
    request,
  };
}
