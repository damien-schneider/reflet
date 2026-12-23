"use client";

import { Switch } from "@ctrl-ui/react/ui/switch";
import { useId } from "react";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";

interface SwitchRowProps {
  hint: string;
  isOn: boolean;
  label: string;
  onChange: (isOn: boolean) => void;
}

/** A setting that is on or off. Members see it and cannot turn it. */
export function SwitchRow({ hint, isOn, label, onChange }: SwitchRowProps) {
  const { isAdmin } = useProjectContext();
  const id = useId();
  return (
    <OptionRow hint={hint} hintId={`${id}-hint`} htmlFor={id} label={label}>
      <Switch
        aria-describedby={`${id}-hint`}
        checked={isOn}
        id={id}
        onCheckedChange={onChange}
        readOnly={!isAdmin}
      />
    </OptionRow>
  );
}
