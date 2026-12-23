"use client";

import type { DisplayFrequency } from "@reflet/survey-core";
import { NumberField } from "@/features/surveys/components/editor/fields/number-field";
import type { SelectOption } from "@/features/surveys/components/editor/fields/select-field";
import { SelectField } from "@/features/surveys/components/editor/fields/select-field";
import type { SettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import { takesRecontactDays } from "@/features/surveys/lib/settings/settings-draft";
import { shareWords } from "@/features/surveys/lib/settings/share-words";

const EVERYONE_PERCENT = 100;

const FREQUENCIES: readonly SelectOption<DisplayFrequency>[] = [
  { label: "Once, answered or not", value: "once" },
  { label: "Again until they finish it", value: "until_completed" },
  { label: "Again, even after they answered", value: "recurring" },
];

/** "% of people, about 1 in 3", because a percentage is hard to picture. */
const shareUnit = (sampleRate: string): string => {
  const words = shareWords(Number(sampleRate));
  return words ? `% of people, ${words}` : "% of people";
};

/** Who sees it, how often, and when enough people have answered. */
export function AudienceFields({ settings }: { settings: SettingsForm }) {
  const { change, draft, issues } = settings;
  return (
    <>
      <SelectField
        label="Each person sees it"
        onChange={(frequency) => change({ frequency })}
        options={FREQUENCIES}
        value={draft.frequency}
      />
      {takesRecontactDays(draft.frequency) ? (
        <NumberField
          error={issues.recontactDays}
          label="Wait before showing it again"
          min={1}
          onChange={(recontactDays) => change({ recontactDays })}
          unit="days"
          value={draft.recontactDays}
        />
      ) : null}
      <NumberField
        error={issues.sampleRate}
        hint="The same person is always in or always out."
        label="Show it to"
        max={EVERYONE_PERCENT}
        min={1}
        onChange={(sampleRate) => change({ sampleRate })}
        unit={shareUnit(draft.sampleRate)}
        value={draft.sampleRate}
      />
      <NumberField
        error={issues.maxResponses}
        hint="The survey closes by itself then. Empty means no limit."
        label="Close after"
        min={1}
        onChange={(maxResponses) => change({ maxResponses })}
        placeholder="No limit"
        unit="finished responses"
        value={draft.maxResponses}
      />
    </>
  );
}
