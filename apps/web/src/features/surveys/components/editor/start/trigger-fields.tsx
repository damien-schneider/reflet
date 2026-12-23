"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { CodeInput } from "@/features/surveys/components/editor/fields/code-input";
import { NumberField } from "@/features/surveys/components/editor/fields/number-field";
import { PageFields } from "@/features/surveys/components/editor/start/page-fields";
import type { SettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import { takesPageUrl } from "@/features/surveys/lib/settings/settings-draft";
import type { TriggerCall } from "@/features/surveys/lib/survey-install-snippets";
import {
  scriptTriggerSnippet,
  sdkTriggerSnippet,
  triggerCallOf,
} from "@/features/surveys/lib/survey-install-snippets";

interface TriggerFieldsProps {
  settings: SettingsForm;
  surveyId: string;
}

function CallSnippets({ call }: { call: TriggerCall }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-2">
      <Text as="span" id={id} size="label" weight="medium">
        What your code calls
      </Text>
      <CodeSnippet
        code={scriptTriggerSnippet(call)}
        copyLabel="Copy the script tag call"
        title="Script tag"
      />
      <CodeSnippet
        code={sdkTriggerSnippet(call)}
        copyLabel="Copy the React call"
        title="React, inside RefletProvider"
      />
    </section>
  );
}

/** What the picked moment still needs: an event name, a wait, a page. */
export function TriggerFields({ settings, surveyId }: TriggerFieldsProps) {
  const { change, draft, issues } = settings;
  const { eventName, triggerType } = draft;
  const call = triggerCallOf({
    _id: surveyId,
    triggerConfig: { eventName },
    triggerType,
  });

  return (
    <>
      {triggerType === "event" ? (
        <Field invalid={Boolean(issues.eventName)}>
          <FieldLabel>Event name</FieldLabel>
          <CodeInput
            onChange={(event) => change({ eventName: event.target.value })}
            placeholder="checkout_completed"
            value={eventName}
          />
          <FieldDescription>
            Your app sends exactly this name when the moment happens.
          </FieldDescription>
          {issues.eventName ? (
            <FieldError match>{issues.eventName}</FieldError>
          ) : null}
        </Field>
      ) : null}
      {triggerType === "time_delay" ? (
        <NumberField
          error={issues.delaySeconds}
          label="Wait"
          min={0}
          onChange={(delaySeconds) => change({ delaySeconds })}
          step={0.5}
          unit="seconds after the page opens"
          value={draft.delaySeconds}
        />
      ) : null}
      {takesPageUrl(triggerType) ? (
        <PageFields
          onChange={(pageUrl) => change({ pageUrl })}
          patterns={draft.pageUrl}
        />
      ) : null}
      {call ? <CallSnippets call={call} /> : null}
    </>
  );
}
