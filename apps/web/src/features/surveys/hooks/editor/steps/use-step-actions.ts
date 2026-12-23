import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { QuestionDraft } from "@reflet/backend/convex/surveys/lib/ai_draft_schema";
import { useMutation } from "convex/react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { QuestionId } from "@/store/surveys";

export interface InsertAnchor {
  /** Insert after this question; `null` inserts first, `undefined` appends. */
  after: QuestionId | null | undefined;
  /** The jump being split, which must now lead to the first inserted step. */
  splits?: { questionId: QuestionId; ruleId?: string };
}

export type InsertSteps = (
  anchor: InsertAnchor,
  drafts: QuestionDraft[]
) => Promise<QuestionId[]>;

/** Adds steps where the anchor says; resolves to their ids, none when it failed. */
export function useInsertSteps(surveyId: Id<"surveys">): InsertSteps {
  const insertSteps = useMutation(api.surveys.mutations.insertSteps);
  return async ({ after, splits }, drafts) => {
    try {
      return await insertSteps({ after, drafts, splits, surveyId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t add the step. Try again.")
      );
      return [];
    }
  };
}

/** Saves a new order. The steps move at once and go back if it fails. */
export function useReorderSteps(surveyId: Id<"surveys">) {
  const reorderQuestions = useMutation(
    api.surveys.mutations.reorderQuestions
  ).withOptimisticUpdate((store, { questionIds }) => {
    const survey = store.getQuery(api.surveys.queries.get, { surveyId });
    if (survey) {
      const questions = questionIds.flatMap((id, order) => {
        const question = survey.questions.find(({ _id }) => _id === id);
        return question ? [{ ...question, order }] : [];
      });
      store.setQuery(
        api.surveys.queries.get,
        { surveyId },
        { ...survey, questions }
      );
    }
  });

  return async (questionIds: QuestionId[]): Promise<void> => {
    try {
      await reorderQuestions({ questionIds, surveyId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t move this step. Try again.")
      );
    }
  };
}

export function useRemoveStep() {
  const deleteQuestion = useMutation(api.surveys.mutations.deleteQuestion);
  return async (questionId: QuestionId): Promise<boolean> => {
    try {
      await deleteQuestion({ questionId });
      return true;
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t delete this step. Try again.")
      );
      return false;
    }
  };
}
