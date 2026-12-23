"use client";

import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { SurveyPosition } from "@reflet/survey-core";
import type { ReactNode } from "react";
import { useId } from "react";
import { ChoiceBar } from "@/components/list/choices/choice-bar";
import { SectionHead } from "@/components/page/section/section-head";
import { AudienceFields } from "@/features/surveys/components/editor/start/audience-fields";
import { ScheduleDateField } from "@/features/surveys/components/editor/start/schedule-date-field";
import { TriggerFields } from "@/features/surveys/components/editor/start/trigger-fields";
import { TriggerOptions } from "@/features/surveys/components/editor/start/trigger-options";
import type { SettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import { showingSentence } from "@/features/surveys/lib/settings/audience-sentence";

const POSITIONS = [
  { label: "Left", value: "bottom_left" },
  { label: "Center", value: "center" },
  { label: "Right", value: "bottom_right" },
] as const satisfies readonly { label: string; value: SurveyPosition }[];

const POSITION_HINTS: Record<SurveyPosition, string> = {
  bottom_left: "In the bottom left corner. People can keep working.",
  bottom_right: "In the bottom right corner. People can keep working.",
  center: "Over the page, in the middle. It asks for full attention.",
};

interface SectionProps {
  children: ReactNode;
  id: string;
  title: string;
}

function Section({ children, id, title }: SectionProps) {
  return (
    <section
      aria-labelledby={id}
      className="border-line flex flex-col gap-5 border-t pt-5"
    >
      <SectionHead as="h3" id={id} title={title} />
      {children}
    </section>
  );
}

function ScheduleFields({ settings }: { settings: SettingsForm }) {
  const { change, draft, issues } = settings;
  return (
    <div className="grid grid-cols-2 gap-3">
      <ScheduleDateField
        edge="start"
        emptyLabel="Right away"
        label="Starts"
        onChange={(startsAt) => change({ startsAt })}
        value={draft.startsAt}
      />
      <ScheduleDateField
        edge="end"
        emptyLabel="Never"
        error={issues.endsAt}
        label="Ends"
        onChange={(endsAt) => change({ endsAt })}
        value={draft.endsAt}
      />
    </div>
  );
}

function PlaceField({ settings }: { settings: SettingsForm }) {
  const { change, draft } = settings;
  return (
    <div className="flex flex-col gap-2">
      <ChoiceBar
        className="self-start"
        label="Where it opens"
        onValueChange={(position) => change({ position })}
        options={POSITIONS}
        value={draft.position}
      />
      <Text as="p" size="label" tone="muted">
        {POSITION_HINTS[draft.position]} The survey link always opens it as a
        full page.
      </Text>
    </div>
  );
}

function NoteField({ settings }: { settings: SettingsForm }) {
  return (
    <Field>
      <FieldLabel>Why you are asking</FieldLabel>
      <Textarea
        onChange={(event) =>
          settings.change({ description: event.target.value })
        }
        rows={2}
        value={settings.draft.description}
      />
      <FieldDescription>
        Shown above the results. It is not part of the survey.
      </FieldDescription>
    </Field>
  );
}

interface StartInspectorProps {
  settings: SettingsForm;
  surveyId: string;
}

/** Everything about when a survey shows, starting with what it adds up to. */
export function StartInspector({ settings, surveyId }: StartInspectorProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-7">
      <Text as="p" className="text-pretty" tone="foreground">
        {showingSentence(settings.draft)}
      </Text>
      <Section id={`${id}-when`} title="When it shows">
        <TriggerOptions
          labelledBy={`${id}-when`}
          onChange={(triggerType) => settings.change({ triggerType })}
          value={settings.draft.triggerType}
        >
          <TriggerFields settings={settings} surveyId={surveyId} />
        </TriggerOptions>
      </Section>
      <Section id={`${id}-who`} title="Who sees it, and how often">
        <AudienceFields settings={settings} />
        <ScheduleFields settings={settings} />
      </Section>
      <Section id={`${id}-where`} title="Where it opens">
        <PlaceField settings={settings} />
      </Section>
      <Section id={`${id}-note`} title="For your team">
        <NoteField settings={settings} />
      </Section>
    </div>
  );
}
