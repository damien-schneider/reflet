"use client";

import { Toggle, ToggleGroup } from "@ctrl-ui/react/ui/toggle";

interface ChoiceBarProps<Value extends string> {
  /** Layout only. */
  className?: string;
  label: string;
  onValueChange: (value: Value) => void;
  options: readonly { label: string; value: Value }[];
  value: Value;
}

/** Two to five answers side by side, exactly one of them picked. */
export function ChoiceBar<Value extends string>({
  className,
  label,
  onValueChange,
  options,
  value,
}: ChoiceBarProps<Value>) {
  return (
    <ToggleGroup
      aria-label={label}
      className={className}
      onValueChange={(values: unknown[]) => {
        const picked = new Set(values);
        const next = options.find((option) => picked.has(option.value));
        if (next) {
          onValueChange(next.value);
        }
      }}
      value={[value]}
    >
      {options.map((option) => (
        <Toggle
          className="[--cui-button-active-background:var(--selected)] [--cui-button-foreground:var(--muted-foreground)]"
          key={option.value}
          value={option.value}
          variant="ghost"
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
