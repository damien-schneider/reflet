"use client";

import { Field } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { DateField } from "@/components/date/date-field";
import { FormField } from "@/components/ui/form/form-field";
import type { DayTime } from "@/lib/day-time";

interface DateTimeFieldProps {
  disabled?: boolean;
  /** The first day that can be picked. */
  from?: number;
  hint?: string;
  label: string;
  /** The form says what is wrong under this name. */
  name: string;
  onChange: (value: DayTime) => void;
  value: DayTime;
}

/** A moment in a form: the day, and the time beside it. */
export function DateTimeField({
  disabled = false,
  from,
  hint,
  label,
  name,
  onChange,
  value,
}: DateTimeFieldProps) {
  return (
    <FormField disabled={disabled} hint={hint} label={label} name={name}>
      <div className="flex w-full gap-2">
        <DateField
          disabled={disabled}
          emptyLabel="Pick a day"
          from={from === undefined ? undefined : new Date(from)}
          isRequired
          onChange={(day) =>
            onChange({ ...value, day: day?.getTime() ?? null })
          }
          value={value.day === null ? null : new Date(value.day)}
        />
        {/* A field of its own, so the label stays with the day. */}
        <Field className="w-auto shrink-0" disabled={disabled}>
          <Input
            aria-label={`${label}, time`}
            onChange={(event) =>
              onChange({ ...value, time: event.target.value })
            }
            type="time"
            value={value.time}
          />
        </Field>
      </div>
    </FormField>
  );
}
