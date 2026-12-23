import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";

export type AiSurveyDraft = FunctionReturnType<
  typeof api.surveys.ai.generateDraft
>;

const draftProblem = (error: unknown): string =>
  isRateLimitedError(error)
    ? "That was a lot of drafts in a short time. Try again in a few minutes."
    : convexErrorMessage(
        error,
        "Couldn’t write questions from that. Try adding more detail."
      );

interface AiDraftOptions {
  /** Whether the dialog or popover around it is open. */
  isOpen?: boolean;
  /** Not called once the person left, so nothing appears behind their back. */
  onDrafted: (draft: AiSurveyDraft) => Promise<void>;
  organizationId: Id<"organizations">;
}

/** Turns a sentence into questions, and says why when it can't. */
export function useAiDraft({
  isOpen,
  onDrafted,
  organizationId,
}: AiDraftOptions) {
  const leaveSignal = useLeaveSignal(isOpen);
  const generateDraft = useAction(api.surveys.ai.generateDraft);
  const [isDrafting, setIsDrafting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const draft = async (prompt: string) => {
    const signal = leaveSignal();
    setProblem(null);
    setIsDrafting(true);
    try {
      const drafted = await generateDraft({ organizationId, prompt });
      if (!signal.aborted) {
        await onDrafted(drafted);
      }
    } catch (error) {
      setProblem(draftProblem(error));
    }
    setIsDrafting(false);
  };

  return { draft, isDrafting, problem };
}
