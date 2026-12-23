import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { SaveNotice } from "@/features/surveys/lib/settings/save-notice";
import { saveNotice } from "@/features/surveys/lib/settings/save-notice";
import type {
  SettingsDraft,
  SettingsIssues,
  SettingsSurvey,
  SurveyDetail,
} from "@/features/surveys/lib/settings/settings-draft";
import {
  settingsIssues,
  settingsToUpdate,
  toSettingsDraft,
} from "@/features/surveys/lib/settings/settings-draft";
import { useEdits } from "@/hooks/use-edits";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

export type SettingsFormSurvey = SettingsSurvey &
  Pick<SurveyDetail, "canEdit" | "completedCount" | "status">;

export interface SettingsForm {
  change: (patch: Partial<SettingsDraft>) => void;
  draft: SettingsDraft;
  /** Why the last save failed, in a sentence a person can use. */
  error: string | null;
  isDirty: boolean;
  /** The last change went through, and nothing was changed since. */
  isSaved: boolean;
  isSaving: boolean;
  issues: SettingsIssues;
  notice: SaveNotice;
  reset: () => void;
  /** Resolves to whether what the form says is stored. */
  save: () => Promise<boolean>;
}

const isStored = (draft: SettingsDraft, survey: SettingsSurvey): boolean =>
  JSON.stringify(settingsToUpdate(draft, survey)) ===
  JSON.stringify(settingsToUpdate(toSettingsDraft(survey), survey));

/** Edits made elsewhere, such as the title in the bar, show up here too. */
export function useSettingsForm(survey: SettingsFormSurvey): SettingsForm {
  const updateSurvey = useMutation(api.surveys.mutations.update);
  const leaveSignal = useLeaveSignal();
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const edits = useEdits(toSettingsDraft(survey));
  const draft = edits.values;
  const issues = settingsIssues(draft);
  const hasIssues = Object.keys(issues).length > 0;
  const isDirty = hasIssues || !isStored(draft, survey);

  const startOver = () => {
    setIsSaved(false);
    setError(null);
  };

  const save = async () => {
    if (hasIssues || !isDirty) {
      return !hasIssues;
    }
    startOver();
    const signal = leaveSignal();
    return await withPending(setIsSaving, async () => {
      try {
        await updateSurvey(settingsToUpdate(draft, survey));
        edits.settle(draft);
        setIsSaved(true);
        return true;
      } catch (failure) {
        const reason = convexErrorMessage(
          failure,
          "Couldn’t save the settings. Try again."
        );
        setError(reason);
        if (signal.aborted) {
          toast.error(`“${survey.title}”: ${reason}`);
        }
        return false;
      }
    });
  };

  return {
    change: (patch) => {
      edits.change(patch);
      startOver();
    },
    draft,
    error,
    isDirty,
    isSaved: isSaved && !isDirty,
    isSaving,
    issues,
    notice: saveNotice(draft, survey, hasIssues),
    reset: () => {
      edits.discard();
      startOver();
    },
    save,
  };
}
