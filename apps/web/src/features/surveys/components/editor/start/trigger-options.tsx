"use client";

import { Radio, RadioGroup } from "@ctrl-ui/react/ui/radio-group";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { TriggerType } from "@reflet/survey-core";
import type { ReactNode } from "react";
import { useId } from "react";
import { TRIGGER_OPTIONS } from "@/features/surveys/lib/constants";

interface TriggerOptionsProps {
  /** What the picked moment still needs to know, right under it. */
  children: ReactNode;
  labelledBy: string;
  onChange: (type: TriggerType) => void;
  value: TriggerType;
}

export function TriggerOptions({
  children,
  labelledBy,
  onChange,
  value,
}: TriggerOptionsProps) {
  const id = useId();
  return (
    <RadioGroup
      aria-labelledby={labelledBy}
      className="flex w-full flex-col gap-4"
      onValueChange={(type) => onChange(type)}
      value={value}
    >
      {TRIGGER_OPTIONS.map(({ hint, label, type }) => (
        <div className="flex flex-col gap-4" key={type}>
          <label
            className="flex cursor-pointer gap-3"
            htmlFor={`${id}-${type}`}
          >
            <Radio
              aria-describedby={`${id}-${type}-hint`}
              aria-label={label}
              className="mt-0.75"
              id={`${id}-${type}`}
              value={type}
            />
            <span className="flex min-w-0 flex-col">
              <Text as="span" tone="foreground">
                {label}
              </Text>
              <Text
                as="span"
                id={`${id}-${type}-hint`}
                size="label"
                tone="muted"
              >
                {hint}
              </Text>
            </span>
          </label>
          {type === value ? (
            <div className="flex flex-col gap-4 ps-7 empty:hidden">
              {children}
            </div>
          ) : null}
        </div>
      ))}
    </RadioGroup>
  );
}
