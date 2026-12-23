"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Text } from "@ctrl-ui/react/ui/typography";

interface NumberFieldProps {
  error?: string;
  hint?: string;
  label: string;
  max?: number;
  min: number;
  onChange: (value: string) => void;
  placeholder?: string;
  step?: number;
  /** After the number: "days", "% of people". */
  unit: string;
  value: string;
}

/** The text is kept as typed, so a wrong number stays with its reason. */
export function NumberField({
  error,
  hint,
  label,
  max,
  min,
  onChange,
  placeholder,
  step = 1,
  unit,
  value,
}: NumberFieldProps) {
  return (
    <Field invalid={Boolean(error)}>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-2.5">
        <Input
          className="w-28 shrink-0"
          inputMode={Number.isInteger(step) ? "numeric" : "decimal"}
          max={max}
          min={min}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          step={step}
          type="number"
          value={value}
        />
        <Text as="span" className="min-w-0" size="label" tone="muted">
          {unit}
        </Text>
      </div>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      {error ? <FieldError match>{error}</FieldError> : null}
    </Field>
  );
}
