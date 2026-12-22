"use client";

import { Label } from "@ctrl-ui/react/ui/label";
import { NativeSelect } from "@ctrl-ui/react/ui/native-select";
import { useId } from "react";

export interface SelectOption<Value extends number | string> {
  isDisabled?: boolean;
  label: string;
  value: Value;
}

interface SelectFieldProps<Value extends number | string> {
  /** Layout only. */
  className?: string;
  label: string;
  onChange: (value: Value) => void;
  options: readonly SelectOption<Value>[];
  value: Value;
}

/** A label and one choice out of a known list. */
export function SelectField<Value extends number | string>({
  className,
  label,
  onChange,
  options,
  value,
}: SelectFieldProps<Value>) {
  const id = useId();
  return (
    <div className={className ?? "flex min-w-0 flex-col gap-1.5"}>
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        className="w-full"
        id={id}
        onChange={(event) => {
          const picked = options.find(
            (option) => String(option.value) === event.target.value
          );
          if (picked) {
            onChange(picked.value);
          }
        }}
        value={String(value)}
      >
        {options.map((option) => (
          <option
            disabled={option.isDisabled}
            key={option.value}
            value={String(option.value)}
          >
            {option.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
