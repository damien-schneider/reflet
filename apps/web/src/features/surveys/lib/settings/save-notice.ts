import type {
  SettingsDraft,
  SurveyDetail,
} from "@/features/surveys/lib/settings/settings-draft";
import { closesOnSave } from "@/features/surveys/lib/settings/settings-draft";
import { countOf } from "@/lib/count-words";

export interface SaveNotice {
  /** Nothing can be saved until the draft is fixed. */
  isBlocking: boolean;
  text: string;
}

export const saveNotice = (
  draft: SettingsDraft,
  survey: Pick<SurveyDetail, "completedCount" | "status">,
  hasIssues: boolean
): SaveNotice => {
  if (hasIssues) {
    return { isBlocking: true, text: "Fix the marked fields to save." };
  }
  if (closesOnSave(draft, survey)) {
    const { completedCount } = survey;
    return {
      isBlocking: false,
      text: `Saving closes the survey: ${countOf(completedCount, "person has", "people have")} already completed it.`,
    };
  }
  return {
    isBlocking: false,
    text:
      survey.status === "active"
        ? "Not saved yet. Saving changes the live survey."
        : "Not saved yet.",
  };
};
