"use client";

import {
  Radio,
  RadioGroup,
  RadioGroupItem,
} from "@ctrl-ui/react/ui/radio-group";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import type { ReleaseStart } from "@/features/changelog/lib/setup/setup-plan";
import { START_OPTIONS } from "@/features/changelog/lib/setup/setup-plan";
import { ConnectActions } from "@/features/github/components/connection/connect-actions";

interface StartStepProps {
  /** The choice needs a repository, and there is none yet. */
  isWaiting: boolean;
  onChange: (start: ReleaseStart) => void;
  value: ReleaseStart;
}

export function StartStep({ isWaiting, onChange, value }: StartStepProps) {
  const id = useId();
  return (
    <>
      <RadioGroup
        aria-label="Where your releases start"
        className="gap-4"
        onValueChange={(next) => {
          const option = START_OPTIONS.find(
            (candidate) => candidate.value === next
          );
          if (option) {
            onChange(option.value);
          }
        }}
        value={value}
      >
        {START_OPTIONS.map((option) => (
          <RadioGroupItem htmlFor={`${id}-${option.value}`} key={option.value}>
            <Radio
              aria-describedby={`${id}-${option.value}-how`}
              aria-label={option.label}
              id={`${id}-${option.value}`}
              value={option.value}
            />
            <span className="flex flex-col gap-0.5">
              <Text as="span" weight="medium">
                {option.label}
              </Text>
              <Text
                as="span"
                className="text-pretty"
                id={`${id}-${option.value}-how`}
                size="label"
                tone="muted"
              >
                {option.how}
              </Text>
            </span>
          </RadioGroupItem>
        ))}
      </RadioGroup>
      {isWaiting ? (
        <div className="flex flex-col items-start gap-3">
          <Text as="p" className="text-pretty" size="label" tone="muted">
            This needs your repository. Connect it, then open these steps again.
          </Text>
          <ConnectActions label="Connect GitHub" />
        </div>
      ) : null}
    </>
  );
}
