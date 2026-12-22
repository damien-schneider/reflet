"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import {
  FieldError,
  FieldGroup,
  FieldItem,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Radio, RadioGroup } from "@ctrl-ui/react/ui/radio-group";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import {
  SettingsRow,
  SettingsSection,
} from "@/features/project/components/settings-page";
import type { FeedbackStatus } from "@/lib/constants";
import { STATUS_OPTIONS } from "@/lib/constants";
import { withPending } from "@/lib/with-pending";

type StaleAction = "archive" | "close";
type SavedStaleSettings = FunctionReturnType<
  typeof api.feedback.stale.getSettings
>["settings"];

interface StaleFormValues {
  action: StaleAction;
  daysText: string;
  enabled: boolean;
  excludeStatuses: FeedbackStatus[];
}

const MAX_DAYS_INACTIVE = 3650;
const DIGITS_ONLY = /^\d+$/;
// Finished feedback is always skipped, so only active statuses can be excluded.
const EXCLUDABLE_STATUSES = STATUS_OPTIONS.filter(
  (option) => option.value !== "completed" && option.value !== "closed"
);
// Starting point offered when an admin first turns the cleanup on; matches the job's fallback.
const FIRST_RUN_VALUES: StaleFormValues = {
  action: "close",
  daysText: "90",
  enabled: false,
  excludeStatuses: ["planned", "in_progress"],
};

const ACTION_OPTIONS: {
  description: string;
  label: string;
  value: StaleAction;
}[] = [
  {
    description: "Set the status to Closed.",
    label: "Close it",
    value: "close",
  },
  {
    description: "Deleted for good after 30 days in the trash.",
    label: "Move it to the trash",
    value: "archive",
  },
];

const toFormValues = (saved: SavedStaleSettings): StaleFormValues =>
  saved
    ? {
        action: saved.action,
        daysText: String(saved.daysInactive),
        enabled: saved.enabled,
        excludeStatuses:
          saved.excludeStatuses ?? FIRST_RUN_VALUES.excludeStatuses,
      }
    : FIRST_RUN_VALUES;

const parseDays = (text: string): number | null => {
  const days = DIGITS_ONLY.test(text) ? Number(text) : Number.NaN;
  return days >= 1 && days <= MAX_DAYS_INACTIVE ? days : null;
};

const isSameForm = (a: StaleFormValues, b: StaleFormValues): boolean => {
  const otherExcluded = new Set(b.excludeStatuses);
  return (
    a.action === b.action &&
    a.daysText === b.daysText &&
    a.enabled === b.enabled &&
    a.excludeStatuses.length === otherExcluded.size &&
    a.excludeStatuses.every((status) => otherExcluded.has(status))
  );
};

interface StaleFeedbackSettingsProps {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}

export function StaleFeedbackSettings({
  isAdmin,
  organizationId,
}: StaleFeedbackSettingsProps) {
  const data = useQuery(api.feedback.stale.getSettings, { organizationId });

  return (
    <SettingsSection
      description="Once a day, close or trash feedback nobody has updated in a while. Completed, closed and merged feedback is never touched."
      title="Stale feedback"
    >
      {data ? (
        <StaleFeedbackForm
          isAdmin={isAdmin}
          organizationId={organizationId}
          saved={data.settings}
        />
      ) : (
        <Skeleton aria-busy="true" className="h-20 w-full" />
      )}
    </SettingsSection>
  );
}

function useSaveStaleSettings(organizationId: Id<"organizations">) {
  const updateSettings = useMutation(api.feedback.stale.updateSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = (values: StaleFormValues, daysInactive: number) =>
    withPending(setIsSaving, async () => {
      setError(null);
      try {
        await updateSettings({
          organizationId,
          settings: {
            action: values.action,
            daysInactive,
            enabled: values.enabled,
            excludeStatuses: values.excludeStatuses,
          },
        });
        toast.success("Stale feedback settings saved");
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn’t save settings");
        return false;
      }
    });

  return { error, isSaving, save };
}

function StaleFeedbackForm({
  isAdmin,
  organizationId,
  saved,
}: StaleFeedbackSettingsProps & { saved: SavedStaleSettings }) {
  const { error, isSaving, save } = useSaveStaleSettings(organizationId);
  const [draft, setDraft] = useState<StaleFormValues | null>(null);
  const savedValues = toFormValues(saved);
  const values = draft ?? savedValues;
  const days = parseDays(values.daysText);
  const canSave =
    isAdmin && !isSaving && days !== null && !isSameForm(values, savedValues);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (canSave && days !== null && (await save(values, days))) {
      setDraft(null);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup variant="card">
        <SettingsRow
          description={values.enabled ? "Runs once a day." : "Off"}
          descriptionId="stale-enabled-status"
          htmlFor="stale-enabled"
          label="Clean up stale feedback"
        >
          <Switch
            aria-describedby="stale-enabled-status"
            checked={values.enabled}
            disabled={!isAdmin}
            id="stale-enabled"
            onCheckedChange={(enabled) => setDraft({ ...values, enabled })}
          />
        </SettingsRow>
        {values.enabled ? (
          <StaleRuleFields
            disabled={!isAdmin}
            onChange={setDraft}
            values={values}
          />
        ) : null}
        {error ? (
          <p className="text-caption text-destructive-text" role="alert">
            {error}
          </p>
        ) : null}
        {isAdmin ? <SaveButton canSave={canSave} isSaving={isSaving} /> : null}
      </FieldGroup>
    </form>
  );
}

function SaveButton({
  canSave,
  isSaving,
}: {
  canSave: boolean;
  isSaving: boolean;
}) {
  return (
    <div className="flex items-center justify-end">
      <Button
        disabled={!canSave}
        size="sm"
        tone="primary"
        type="submit"
        variant="solid"
      >
        {isSaving ? (
          <>
            <Spinner aria-hidden data-icon="inline-start" size="xs" />
            Saving…
          </>
        ) : (
          "Save changes"
        )}
      </Button>
    </div>
  );
}

interface StaleRuleFieldsProps {
  disabled: boolean;
  onChange: (values: StaleFormValues) => void;
  values: StaleFormValues;
}

function StaleRuleFields({ disabled, onChange, values }: StaleRuleFieldsProps) {
  return (
    <>
      <DaysField disabled={disabled} onChange={onChange} values={values} />
      <ActionField disabled={disabled} onChange={onChange} values={values} />
      <SkipStatusesField
        disabled={disabled}
        onChange={onChange}
        values={values}
      />
    </>
  );
}

function DaysField({ disabled, onChange, values }: StaleRuleFieldsProps) {
  const daysInvalid = parseDays(values.daysText) === null;
  return (
    <SettingsRow
      description="Days since the feedback was last updated."
      descriptionId="stale-days-description"
      htmlFor="stale-days"
      label="Inactive for"
    >
      <InputGroup data-disabled={disabled || undefined}>
        <Input
          aria-describedby="stale-days-description stale-days-error"
          aria-invalid={daysInvalid || undefined}
          disabled={disabled}
          id="stale-days"
          inputMode="numeric"
          onChange={(event) =>
            onChange({ ...values, daysText: event.target.value.trim() })
          }
          value={values.daysText}
        />
        <InputGroupAddon>days</InputGroupAddon>
      </InputGroup>
      <FieldError id="stale-days-error" match={daysInvalid}>
        Enter a whole number from 1 to {MAX_DAYS_INACTIVE}.
      </FieldError>
    </SettingsRow>
  );
}

function ActionField({ disabled, onChange, values }: StaleRuleFieldsProps) {
  return (
    <SettingsRow label={<span id="stale-action-label">Then</span>}>
      <RadioGroup<StaleAction>
        aria-labelledby="stale-action-label"
        className="flex flex-col gap-2"
        disabled={disabled}
        onValueChange={(action) => onChange({ ...values, action })}
        value={values.action}
      >
        {ACTION_OPTIONS.map((option) => (
          <FieldItem className="items-start gap-2" key={option.value}>
            <Radio value={option.value} />
            <FieldLabel className="flex flex-col">
              <span className="text-label">{option.label}</span>
              <span className="text-caption text-muted-foreground">
                {option.description}
              </span>
            </FieldLabel>
          </FieldItem>
        ))}
      </RadioGroup>
    </SettingsRow>
  );
}

function SkipStatusesField({
  disabled,
  onChange,
  values,
}: StaleRuleFieldsProps) {
  const toggleStatus = (status: FeedbackStatus, checked: boolean) =>
    onChange({
      ...values,
      excludeStatuses: checked
        ? [...values.excludeStatuses, status]
        : values.excludeStatuses.filter((s) => s !== status),
    });

  return (
    <SettingsRow
      description="Feedback in these statuses is never cleaned up."
      label={<span id="stale-skip-label">Leave alone</span>}
    >
      <fieldset
        aria-labelledby="stale-skip-label"
        className="flex flex-col gap-2"
      >
        {EXCLUDABLE_STATUSES.map((option) => (
          <FieldItem className="gap-2" key={option.value}>
            <Checkbox
              checked={values.excludeStatuses.includes(option.value)}
              disabled={disabled}
              onCheckedChange={(checked) => toggleStatus(option.value, checked)}
            />
            <FieldLabel>{option.label}</FieldLabel>
          </FieldItem>
        ))}
      </fieldset>
    </SettingsRow>
  );
}
