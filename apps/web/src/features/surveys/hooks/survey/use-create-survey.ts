import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import type { SurveyTemplate } from "@/features/surveys/lib/templates/template-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";

export type SurveyBlueprint = Omit<
  FunctionArgs<typeof api.surveys.mutations.create>,
  "organizationId"
>;

export const BLANK_TITLE = "Untitled survey";

export const BLANK_SURVEY: SurveyBlueprint = {
  questions: [],
  title: BLANK_TITLE,
  triggerType: "manual",
};

export const blueprintOf = (template: SurveyTemplate): SurveyBlueprint => ({
  description: template.description,
  endings: template.endings,
  questions: template.questions,
  title: template.name,
  triggerConfig: template.triggerConfig,
  triggerType: template.triggerType,
});

interface CreateSurvey {
  create: (key: string, blueprint: SurveyBlueprint) => Promise<void>;
  /** What was picked, while its draft is being saved. */
  pendingKey: string | null;
}

/** Saves a draft and opens it, so the first thing you see is the survey itself. */
export function useCreateSurvey({
  organizationId,
  orgSlug,
}: {
  organizationId: Id<"organizations">;
  orgSlug: string;
}): CreateSurvey {
  const router = useRouter();
  const createSurvey = useMutation(api.surveys.mutations.create);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  return {
    create: async (key, blueprint) => {
      setPendingKey(key);
      try {
        const surveyId = await createSurvey({ ...blueprint, organizationId });
        router.push(surveyLinks(orgSlug, surveyId).edit);
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t create the survey. Try again.")
        );
        setPendingKey(null);
      }
    },
    pendingKey,
  };
}
