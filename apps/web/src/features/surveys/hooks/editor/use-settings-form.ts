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
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

export type SettingsFormSurvey = SettingsSurvey &
  Pick<SurveyDetail, "canEdit" | "completedCount" | "status">;

export interface SettingsForm {
  change: (patch: Partial<SettingsDraft>) => void;
  draft: SettingsDraft;
  isDirty: boolean;
  isSaving: boolean;
  issues: SettingsIssues;
  notice: SaveNotice;
  reset: () => void;
  save: () => Promise<void>;
}

/**
 * Only the fields somebody changed live in state, so edits made elsewhere (the
 * title in the bar, another admin) show up here instead of being saved back.
 */
export function useSettingsForm(survey: SettingsFormSurvey): SettingsForm {
  const updateSurvey = useMutation(api.surveys.mutations.update);
  const [edits, setEdits] = useState<Partial<SettingsDraft>>({});
  const [isSaving, setIsSaving] = useState(false);
  const baseline = toSettingsDraft(survey);
  const draft: SettingsDraft = { ...baseline, ...edits };
  const issues = settingsIssues(draft);
  const hasIssues = Object.keys(issues).length > 0;
  const isDirty =
    hasIssues ||
    JSON.stringify(settingsToUpdate(draft, survey)) !==
      JSON.stringify(settingsToUpdate(baseline, survey));

  const save = async () => {
    if (hasIssues || !isDirty) {
      return;
    }
    await withPending(setIsSaving, async () => {
      try {
        await updateSurvey(settingsToUpdate(draft, survey));
        setEdits({});
        toast.success("Saved");
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t save the settings. Try again.")
        );
      }
    });
  };

  return {
    change: (patch) => setEdits((previous) => ({ ...previous, ...patch })),
    draft,
    isDirty,
    isSaving,
    issues,
    notice: saveNotice(draft, survey, hasIssues),
    reset: () => setEdits({}),
    save,
  };
}
