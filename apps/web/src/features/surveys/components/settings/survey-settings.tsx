"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldSet,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { NativeSelect } from "@ctrl-ui/react/ui/native-select";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { SurveyPosition } from "@reflet/survey-core";
import { SURVEY_POSITIONS } from "@reflet/survey-core";
import { useMutation } from "convex/react";
import type { FormEvent, ReactNode } from "react";
import { useState } from "react";
import { AudienceFields } from "@/features/surveys/components/settings/audience-fields";
import { TriggerFields } from "@/features/surveys/components/settings/trigger-fields";
import { TriggerPicker } from "@/features/surveys/components/settings/trigger-picker";
import type {
  SettingsDraft,
  SettingsIssues,
  SettingsSurvey,
  SurveyDetail,
} from "@/features/surveys/lib/settings/settings-draft";
import {
  closesOnSave,
  settingsIssues,
  settingsToUpdate,
  toSettingsDraft,
} from "@/features/surveys/lib/settings/settings-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const POSITION_LABELS: Record<SurveyPosition, string> = {
  bottom_left: "Bottom left",
  bottom_right: "Bottom right",
  center: "Center of the screen",
};

const isSurveyPosition = (value: string): value is SurveyPosition =>
  SURVEY_POSITIONS.some((position) => position === value);

type SurveySettingsSurvey = SettingsSurvey &
  Pick<SurveyDetail, "canEdit" | "completedCount" | "status">;

function SettingsSection({
  children,
  description,
  id,
  title,
}: {
  children: ReactNode;
  description: string;
  id: string;
  title: string;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Heading id={id} level={3} size="heading-2">
          {title}
        </Heading>
        <p className="text-muted-foreground text-sm text-pretty">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

interface SettingsFormFieldsProps {
  draft: SettingsDraft;
  issues: SettingsIssues;
  onChange: (patch: Partial<SettingsDraft>) => void;
}

function GeneralFields({ draft, issues, onChange }: SettingsFormFieldsProps) {
  return (
    <SettingsSection
      description="What respondents see at the top of the survey."
      id="settings-general"
      title="General"
    >
      <Field invalid={Boolean(issues.title)}>
        <FieldLabel htmlFor="settings-title">Title</FieldLabel>
        <Input
          id="settings-title"
          onChange={(event) => onChange({ title: event.target.value })}
          value={draft.title}
        />
        <FieldError match={Boolean(issues.title)}>{issues.title}</FieldError>
      </Field>
      <Field>
        <FieldLabel htmlFor="settings-description">Description</FieldLabel>
        <Input
          id="settings-description"
          onChange={(event) => onChange({ description: event.target.value })}
          placeholder="Optional"
          value={draft.description}
        />
      </Field>
    </SettingsSection>
  );
}

function AppearanceFields({
  draft,
  onChange,
}: Omit<SettingsFormFieldsProps, "issues">) {
  return (
    <SettingsSection
      description="Where the survey opens in your app. Hosted links always show it full page."
      id="settings-appearance"
      title="Appearance"
    >
      <Field>
        <FieldLabel htmlFor="settings-position">Position</FieldLabel>
        <NativeSelect
          className="w-full sm:w-64"
          id="settings-position"
          onChange={(event) => {
            if (isSurveyPosition(event.target.value)) {
              onChange({ position: event.target.value });
            }
          }}
          value={draft.position}
        >
          {SURVEY_POSITIONS.map((position) => (
            <option key={position} value={position}>
              {POSITION_LABELS[position]}
            </option>
          ))}
        </NativeSelect>
        <FieldDescription>
          Center opens as a dialog over the page.
        </FieldDescription>
      </Field>
    </SettingsSection>
  );
}

interface SaveNotice {
  /** Blocking notices disable Save until the user fixes the draft. */
  blocking: boolean;
  text: string;
}

function SaveBar({
  isSaving,
  notice,
  onReset,
}: {
  isSaving: boolean;
  notice: SaveNotice | null;
  onReset: () => void;
}) {
  return (
    <div className="bg-background sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 pl-4 shadow-sm">
      <p className="text-sm text-pretty" role="status">
        {notice?.text ?? "You have unsaved changes."}
      </p>
      <div className="flex items-center gap-2">
        <Button
          disabled={isSaving}
          onClick={onReset}
          type="button"
          variant="ghost"
        >
          Reset
        </Button>
        <Button
          disabled={isSaving || notice?.blocking === true}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}

const saveNotice = (
  draft: SettingsDraft,
  survey: SurveySettingsSurvey,
  hasIssues: boolean
): SaveNotice | null => {
  if (hasIssues) {
    return { blocking: true, text: "Fix the highlighted fields to save." };
  }
  if (closesOnSave(draft, survey)) {
    const { completedCount } = survey;
    return {
      blocking: false,
      text: `Saving closes the survey: ${completedCount} ${completedCount === 1 ? "person has" : "people have"} already completed it.`,
    };
  }
  return null;
};

/**
 * Only the fields the user changed live in state, so edits made elsewhere
 * (the header title, another admin) show up here instead of being saved back.
 */
export function SurveySettings({ survey }: { survey: SurveySettingsSurvey }) {
  const updateSurvey = useMutation(api.surveys.mutations.update);
  const baseline = toSettingsDraft(survey);
  const [edits, setEdits] = useState<Partial<SettingsDraft>>({});
  const [isSaving, setIsSaving] = useState(false);
  const draft: SettingsDraft = { ...baseline, ...edits };

  const issues = settingsIssues(draft);
  const hasIssues = Object.keys(issues).length > 0;
  const isDirty =
    hasIssues ||
    JSON.stringify(settingsToUpdate(draft, survey)) !==
      JSON.stringify(settingsToUpdate(baseline, survey));

  const updateDraft = (patch: Partial<SettingsDraft>) =>
    setEdits((previous) => ({ ...previous, ...patch }));

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hasIssues || !isDirty) {
      return;
    }
    await withPending(setIsSaving, async () => {
      try {
        await updateSurvey(settingsToUpdate(draft, survey));
        setEdits({});
        toast.success("Settings saved");
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t save settings. Try again.")
        );
      }
    });
  };

  return (
    <form
      className="flex max-w-2xl flex-col gap-10 pb-24"
      noValidate
      onSubmit={handleSave}
    >
      {survey.canEdit ? null : (
        <p className="text-muted-foreground text-sm text-pretty" role="note">
          Only organization admins can change these settings.
        </p>
      )}
      <FieldSet className="gap-10" disabled={!survey.canEdit}>
        <GeneralFields draft={draft} issues={issues} onChange={updateDraft} />
        <SettingsSection
          description="Choose the moment this survey appears in your app."
          id="settings-trigger"
          title="Trigger"
        >
          <TriggerPicker
            labelledBy="settings-trigger"
            onChange={(triggerType) => updateDraft({ triggerType })}
            value={draft.triggerType}
          />
          <TriggerFields
            draft={draft}
            issues={issues}
            onChange={updateDraft}
            surveyId={survey._id}
          />
        </SettingsSection>
        <SettingsSection
          description="Decide who sees it, how often, and for how long it runs."
          id="settings-audience"
          title="Audience and frequency"
        >
          <AudienceFields
            draft={draft}
            issues={issues}
            onChange={updateDraft}
          />
        </SettingsSection>
        <AppearanceFields draft={draft} onChange={updateDraft} />
      </FieldSet>

      {isDirty && survey.canEdit ? (
        <SaveBar
          isSaving={isSaving}
          notice={saveNotice(draft, survey, hasIssues)}
          onReset={() => setEdits({})}
        />
      ) : null}
    </form>
  );
}
