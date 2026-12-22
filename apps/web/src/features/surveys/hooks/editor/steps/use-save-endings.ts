import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SurveyEnding } from "@reflet/survey-core";
import { useMutation } from "convex/react";
import { createRuleId } from "@/features/surveys/lib/flow/rules";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** A new way to finish, polite before anyone edits it. */
export const newEnding = (): SurveyEnding => ({
  description: "Thanks for taking the time to answer.",
  id: createRuleId(),
  title: "Thank you!",
});

/** Endings are saved as one list, shown at once and taken back if it fails. */
export function useSaveEndings(surveyId: Id<"surveys">) {
  const updateSurvey = useMutation(
    api.surveys.mutations.update
  ).withOptimisticUpdate((store, { endings }) => {
    const survey = store.getQuery(api.surveys.queries.get, { surveyId });
    if (survey && endings) {
      store.setQuery(
        api.surveys.queries.get,
        { surveyId },
        { ...survey, endings }
      );
    }
  });

  return async (endings: SurveyEnding[]): Promise<boolean> => {
    try {
      await updateSurvey({ endings, surveyId });
      return true;
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t save the endings. Try again.")
      );
      return false;
    }
  };
}
