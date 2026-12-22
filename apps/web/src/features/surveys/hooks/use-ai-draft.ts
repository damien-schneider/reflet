import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";

export const MAX_PROMPT_CHARS = 2000;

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

/** Turns a sentence into questions, and says why when it can't. */
export function useAiDraft(
  organizationId: Id<"organizations">,
  onDrafted: (draft: AiSurveyDraft) => Promise<void>
) {
  const generateDraft = useAction(api.surveys.ai.generateDraft);
  const [isDrafting, setIsDrafting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const draft = async (prompt: string) => {
    setProblem(null);
    setIsDrafting(true);
    try {
      await onDrafted(await generateDraft({ organizationId, prompt }));
    } catch (error) {
      setProblem(draftProblem(error));
    }
    setIsDrafting(false);
  };

  return { draft, isDrafting, problem };
}
