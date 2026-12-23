"use client";

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "@ctrl-ui/react/ui/autocomplete";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { TextLink } from "@ctrl-ui/react/ui/typography";
import {
  MAX_MONITOR_KEYWORD_LENGTH,
  MAX_TITLE_LENGTH,
} from "@reflet/backend/convex/shared/constants";
import Link from "next/link";
import { useId } from "react";
import { FormField } from "@/components/ui/form/form-field";
import { ChoiceField } from "@/features/status/components/sheet/choice-field";
import type { MonitorDraft } from "@/features/status/lib/health/monitor-draft";
import {
  ALERT_THRESHOLDS,
  CHECK_INTERVALS,
  nameFromUrl,
  SLOW_THRESHOLDS,
  toFullUrl,
} from "@/features/status/lib/health/monitor-draft";

export interface MonitorFieldsProps {
  draft: MonitorDraft;
  onChange: (change: Partial<MonitorDraft>) => void;
}

interface GroupFieldProps extends MonitorFieldsProps {
  groupNames: string[];
}

/** What an empty name becomes. Visitors need one that somebody wrote. */
const nameHint = ({ isPublic, url }: MonitorDraft): string | undefined => {
  if (isPublic) {
    return;
  }
  return url.trim() ? nameFromUrl(toFullUrl(url)) : "Taken from the address";
};

export function NameField({ draft, onChange }: MonitorFieldsProps) {
  return (
    <FormField label="Name" name="name">
      <Input
        autoComplete="off"
        maxLength={MAX_TITLE_LENGTH}
        onChange={(event) => onChange({ name: event.target.value })}
        placeholder={nameHint(draft)}
        value={draft.name}
      />
    </FormField>
  );
}

export function GroupField({ draft, groupNames, onChange }: GroupFieldProps) {
  return (
    <Field>
      <FieldLabel>Group</FieldLabel>
      <Autocomplete
        items={groupNames}
        onValueChange={(groupName) => onChange({ groupName })}
        value={draft.groupName}
      >
        <AutocompleteInput
          autoComplete="off"
          maxLength={MAX_TITLE_LENGTH}
          placeholder="No group"
        />
        {groupNames.length > 0 ? (
          <AutocompleteContent>
            <AutocompleteList>
              {(group: string) => (
                <AutocompleteItem key={group} value={group}>
                  {group}
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        ) : null}
      </Autocomplete>
    </Field>
  );
}

interface ScheduleFieldsProps extends MonitorFieldsProps {
  /** Checks every minute are part of Pro. */
  isPro: boolean;
  plansHref: string;
}

export function IntervalField({
  draft,
  isPro,
  onChange,
  plansHref,
}: ScheduleFieldsProps) {
  return (
    <ChoiceField
      choices={CHECK_INTERVALS.filter(({ value }) => isPro || value > 1)}
      hint={
        isPro ? undefined : (
          <>
            Checks every minute are part of{" "}
            <TextLink render={<Link href={plansHref} />}>Pro</TextLink>.
          </>
        )
      }
      label="Check it"
      onChange={(checkIntervalMinutes) => onChange({ checkIntervalMinutes })}
      value={draft.checkIntervalMinutes}
    />
  );
}

export function SlowField({ draft, onChange }: MonitorFieldsProps) {
  return (
    <ChoiceField
      choices={SLOW_THRESHOLDS}
      hint="Slow days are marked. They don’t lower uptime or open an incident."
      label="Call it slow"
      onChange={(slowAboveMs) => onChange({ slowAboveMs })}
      value={draft.slowAboveMs}
    />
  );
}

export function AlertAfterField({ draft, onChange }: MonitorFieldsProps) {
  return (
    <ChoiceField
      choices={ALERT_THRESHOLDS}
      hint="Then Reflet opens an incident and alerts your team."
      label="Call it down after"
      onChange={(alertThreshold) => onChange({ alertThreshold })}
      value={draft.alertThreshold}
    />
  );
}

/** What a good answer looks like, for services that need more than "it responds". */
export function AnswerFields({ draft, onChange }: MonitorFieldsProps) {
  const codesId = useId();
  const keywordId = useId();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor={codesId}>Expected status codes</FieldLabel>
        <Input
          autoComplete="off"
          id={codesId}
          inputMode="numeric"
          onChange={(event) => onChange({ statusCodes: event.target.value })}
          placeholder="Any 2xx or 3xx"
          spellCheck={false}
          value={draft.statusCodes}
        />
        <FieldDescription>Separate codes with commas.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={keywordId}>Page contains</FieldLabel>
        <Input
          autoComplete="off"
          id={keywordId}
          maxLength={MAX_MONITOR_KEYWORD_LENGTH}
          onChange={(event) => onChange({ keyword: event.target.value })}
          placeholder="Any text"
          spellCheck={false}
          value={draft.keyword}
        />
        <FieldDescription>
          Case-sensitive, and only on 2xx answers.
        </FieldDescription>
      </Field>
    </div>
  );
}

interface PublicFieldProps extends MonitorFieldsProps {
  /** It did not answer just now, which visitors would read at once. */
  isFailing?: boolean;
}

export function PublicField({ draft, isFailing, onChange }: PublicFieldProps) {
  const id = useId();
  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>Show on the public page</FieldLabel>
        <FieldDescription>
          {isFailing && draft.isPublic
            ? "It didn’t answer, so customers would see it in trouble at once."
            : "Customers see its name, its uptime and its incidents there."}
        </FieldDescription>
      </FieldContent>
      <Switch
        checked={draft.isPublic}
        id={id}
        onCheckedChange={(isPublic) => onChange({ isPublic })}
      />
    </Field>
  );
}
