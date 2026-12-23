"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { PersonTone } from "@/components/brand/person-mark";
import { PersonMark } from "@/components/brand/person-mark";
import type { Identity } from "@/features/homepage/components/developers/code-samples";
import { IDENTITIES } from "@/features/homepage/components/developers/code-samples";

const TONE: Record<Identity, PersonTone> = {
  named: "dark",
  nobody: "light",
  signed: "told",
};

interface IdentityLadderProps {
  identity: Identity;
  onSelect: (identity: Identity) => void;
}

/** Who is reporting decides what they can do, and what the code looks like. */
export function IdentityLadder({ identity, onSelect }: IdentityLadderProps) {
  return (
    <fieldset>
      <legend className="sr-only">Who is reporting?</legend>
      <div className="-mx-4 grid gap-1 md:mr-0 md:grid-cols-3 md:gap-2">
        {IDENTITIES.map((entry) => (
          <Button
            active={entry.identity === identity}
            aria-pressed={entry.identity === identity}
            className="w-full justify-start [--cui-button-icon:1.5rem] [--cui-button-padding-block:1rem] [--cui-button-padding-inline:1rem] [--cui-button-radius:var(--radius-xl)]"
            key={entry.identity}
            layout="tile"
            onClick={() => onSelect(entry.identity)}
            size="lg"
            variant="quiet"
          >
            <span className="flex w-full items-start gap-3.5 self-stretch text-left whitespace-normal">
              <span className="mt-0.5 [&_svg]:size-6">
                <PersonMark tone={TONE[entry.identity]} />
              </span>
              <span className="flex flex-col gap-0.5">
                <Text size="heading-4" tone="foreground" weight="medium">
                  {entry.name}
                </Text>
                <Text tone="foreground" weight="normal">
                  {entry.can}
                </Text>
                <Text size="caption" tone="muted" weight="normal">
                  {entry.when}
                </Text>
              </span>
            </span>
          </Button>
        ))}
      </div>
    </fieldset>
  );
}
