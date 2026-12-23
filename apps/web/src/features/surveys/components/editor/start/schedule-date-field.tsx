"use client";

import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { endOfDay } from "date-fns";
import { DateField } from "@/components/date/date-field";

interface ScheduleDateFieldProps {
  /** A start counts from midnight, an end runs to the last moment of its day. */
  edge: "end" | "start";
  /** What no date means, e.g. "Right away". */
  emptyLabel: string;
  error?: string;
  label: string;
  onChange: (at: number | null) => void;
  value: number | null;
}

export function ScheduleDateField({
  edge,
  emptyLabel,
  error,
  label,
  onChange,
  value,
}: ScheduleDateFieldProps) {
  return (
    <Field className="min-w-0" invalid={error !== undefined}>
      <FieldLabel>{label}</FieldLabel>
      <DateField
        emptyLabel={emptyLabel}
        onChange={(day) => {
          const at = day && edge === "end" ? endOfDay(day) : day;
          onChange(at?.getTime() ?? null);
        }}
        value={value === null ? null : new Date(value)}
      />
      {error ? <FieldError match>{error}</FieldError> : null}
    </Field>
  );
}
