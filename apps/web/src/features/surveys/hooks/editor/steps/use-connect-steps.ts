import { toast } from "@ctrl-ui/react/ui/toast";
import { useUpdateQuestion } from "@/features/surveys/hooks/editor/steps/use-update-question";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import { planConnection } from "@/features/surveys/lib/flow/editing/connect";
import type { FlowModel } from "@/features/surveys/lib/flow/model";

/** Saves a line drawn between two steps, then opens what it became. */
export function useConnectSteps(model: FlowModel) {
  const updateQuestion = useUpdateQuestion(model.survey._id);
  const selectStep = useSelectStep();

  return async (sourceId: string, targetNodeId: string): Promise<void> => {
    const plan = planConnection(model, sourceId, targetNodeId);
    if (!plan) {
      return;
    }
    if (plan.kind === "problem") {
      toast.error(plan.message);
      return;
    }
    if (await updateQuestion(plan.questionId, plan.patch)) {
      selectStep({
        kind: "question",
        questionId: plan.questionId,
        ruleId: plan.kind === "rule" ? plan.ruleId : undefined,
      });
    }
  };
}
