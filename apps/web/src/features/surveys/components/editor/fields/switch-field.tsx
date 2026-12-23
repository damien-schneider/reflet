"use client";

import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";

interface SwitchFieldProps {
  checked: boolean;
  /** What being on means, in a few words. */
  hint?: string;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}

export function SwitchField({
  checked,
  hint,
  label,
  onCheckedChange,
}: SwitchFieldProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col">
        <Label htmlFor={id}>{label}</Label>
        {hint ? (
          <Text as="p" id={`${id}-hint`} size="label" tone="muted">
            {hint}
          </Text>
        ) : null}
      </div>
      <Switch
        aria-describedby={hint ? `${id}-hint` : undefined}
        checked={checked}
        id={id}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}
