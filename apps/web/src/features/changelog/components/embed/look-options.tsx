"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLink } from "@/components/list/arrow-link";
import { ChoiceBar } from "@/components/list/choices/choice-bar";
import { TextMenu } from "@/components/list/text-menu";
import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";
import {
  MODES,
  POSITIONS,
  THEMES,
} from "@/features/changelog/lib/embed/widget-look";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";

interface LookOptionsProps {
  look: WidgetLook;
  onChange: (changes: Partial<WidgetLook>) => void;
}

/** Three choices. The preview beside them answers right away. */
export function LookOptions({ look, onChange }: LookOptionsProps) {
  const { orgSlug } = useProjectContext();
  const mode = MODES.find(({ value }) => value === look.mode);
  return (
    <section aria-label="How it looks" className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <ChoiceBar
          className="self-start"
          label="How it appears"
          onValueChange={(next) => onChange({ mode: next })}
          options={MODES}
          value={look.mode}
        />
        <Text
          aria-live="polite"
          as="p"
          className="text-pretty"
          size="label"
          tone="muted"
        >
          {mode?.how}
        </Text>
      </div>
      {look.mode === "card" ? (
        <OptionRow label="Corner">
          <TextMenu
            label="Corner"
            onValueChange={(position) => onChange({ position })}
            options={POSITIONS}
            value={look.position}
          />
        </OptionRow>
      ) : null}
      <OptionRow label="Light or dark">
        <TextMenu
          label="Light or dark"
          onValueChange={(theme) => onChange({ theme })}
          options={THEMES}
          value={look.theme}
        />
      </OptionRow>
      <OptionRow label="Color">
        <Text mono size="label" tone="muted">
          {look.primaryColor}
        </Text>
        <ArrowLink href={`/dashboard/${orgSlug}/project/portal`}>
          Change
        </ArrowLink>
      </OptionRow>
    </section>
  );
}
