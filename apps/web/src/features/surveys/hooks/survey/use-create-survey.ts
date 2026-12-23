import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import type { SurveyTemplate } from "@/features/surveys/lib/templates/template-draft";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { convexErrorMessage } from "@/lib/convex-error-message";

export type SurveyBlueprint = Omit<
  FunctionArgs<typeof api.surveys.mutations.create>,
  "organizationId"
>;

const BLANK_TITLE = "Untitled survey";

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

export interface CreateSurveyOptions {
  /** Whether the dialog around it is open. */
  isOpen?: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

/**
 * Saves a draft and opens it, so the first thing you see is the survey itself.
 * Somebody who left meanwhile is told where it is instead.
 */
export function useCreateSurvey({
  isOpen,
  organizationId,
  orgSlug,
}: CreateSurveyOptions): CreateSurvey {
  const router = useRouter();
  const leaveSignal = useLeaveSignal(isOpen);
  const createSurvey = useMutation(api.surveys.mutations.create);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  return {
    create: async (key, blueprint) => {
      const signal = leaveSignal();
      setPendingKey(key);
      try {
        const surveyId = await createSurvey({ ...blueprint, organizationId });
        const open = () => router.push(surveyLinks(orgSlug, surveyId).edit);
        if (signal.aborted) {
          setPendingKey(null);
          toast.success(`“${blueprint.title}” is saved as a draft`, {
            actionProps: { children: "Open", onClick: open },
          });
        } else {
          open();
        }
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
