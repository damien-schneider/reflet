"use client";

import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import type { ReactNode } from "react";

interface Choice {
  label: string;
  value: number;
}

interface ChoiceFieldProps {
  choices: readonly Choice[];
  hint?: ReactNode;
  label: string;
  onChange: (value: number) => void;
  value: number;
}

/** A number picked by its meaning, e.g. "Every 5 minutes". */
export function ChoiceField({
  choices,
  hint,
  label,
  onChange,
  value,
}: ChoiceFieldProps) {
  // Another tool can save a number that is not on the list; keep it visible.
  const known = choices.some((choice) => choice.value === value)
    ? choices
    : [...choices, { label: String(value), value }];
  const items = known.map((choice) => ({
    label: choice.label,
    value: String(choice.value),
  }));
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select
        items={items}
        onValueChange={(next) => onChange(Number(next))}
        value={String(value)}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </Field>
  );
}
