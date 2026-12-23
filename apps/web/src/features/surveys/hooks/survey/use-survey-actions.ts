import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { showUndoToast } from "@/components/state/undo-toast";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import { statusChangeMessage } from "@/features/surveys/lib/survey-status";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { SurveyStatus } from "@/store/surveys";

export interface SurveyRef {
  _id: Id<"surveys">;
  status: SurveyStatus;
  title: string;
}

export interface SurveyActions {
  /** Resolves to whether it worked; a failure has already been explained. */
  changeStatus: (survey: SurveyRef, target: SurveyStatus) => Promise<boolean>;
  duplicate: (survey: SurveyRef) => Promise<void>;
  remove: (survey: SurveyRef) => Promise<boolean>;
}

/** Stores what is on screen before people see it. False stops there. */
export type BeforeLive = () => Promise<boolean>;

/** Everything an admin can do to a survey as a whole, from the list or its own pages. */
export function useSurveyActions(
  orgSlug: string,
  beforeLive?: BeforeLive
): SurveyActions {
  const router = useRouter();
  const updateStatus = useMutation(api.surveys.mutations.updateStatus);
  const deleteSurvey = useMutation(api.surveys.mutations.deleteSurvey);
  const duplicateSurvey = useMutation(api.surveys.mutations.duplicate);

  return {
    changeStatus: async (survey, target) => {
      const surveyId = survey._id;
      const previous = survey.status;
      if (target === "active" && beforeLive && !(await beforeLive())) {
        return false;
      }
      try {
        await updateStatus({ status: target, surveyId });
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t change the survey. Try again.")
        );
        return false;
      }
      // Undo brings the survey back exactly as it was: live again after a
      // pause, with the settings it had. What is on screen since stays unsaved.
      showUndoToast({
        message: statusChangeMessage(survey.title, target),
        onUndo: () => updateStatus({ status: previous, surveyId }),
      });
      return true;
    },
    duplicate: async (survey) => {
      try {
        const copyId = await duplicateSurvey({ surveyId: survey._id });
        toast.success("Duplicated as a draft", {
          actionProps: {
            children: "Open",
            onClick: () => router.push(surveyLinks(orgSlug, copyId).edit),
          },
        });
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t duplicate the survey. Try again.")
        );
      }
    },
    remove: async (survey) => {
      try {
        await deleteSurvey({ surveyId: survey._id });
        toast.success(`“${survey.title}” is deleted`);
        return true;
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t delete the survey. Try again.")
        );
        return false;
      }
    },
  };
}
