"use client";

import { Label } from "@ctrl-ui/react/ui/label";
import { NativeSelect } from "@ctrl-ui/react/ui/native-select";
import { useId } from "react";
import type { TargetOption } from "@/features/surveys/lib/flow/editing/targets";

const GROUPS = ["Later steps", "Endings"] as const;

interface TargetSelectProps {
  /** Offered first, e.g. the step that comes next anyway. */
  fallback?: { key: string; label: string };
  label: string;
  /** No option means the fallback was picked. */
  onChange: (option: TargetOption | undefined) => void;
  options: readonly TargetOption[];
  value: string;
}

export function TargetSelect({
  fallback,
  label,
  onChange,
  options,
  value,
}: TargetSelectProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        className="w-full"
        id={id}
        onChange={(event) =>
          onChange(options.find(({ key }) => key === event.target.value))
        }
        value={value}
      >
        {fallback ? (
          <option value={fallback.key}>{fallback.label}</option>
        ) : null}
        {GROUPS.map((group) => {
          const inGroup = options.filter((option) => option.group === group);
          return inGroup.length > 0 ? (
            <optgroup key={group} label={group}>
              {inGroup.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ) : null;
        })}
      </NativeSelect>
    </div>
  );
}
