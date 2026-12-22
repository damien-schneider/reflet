import { Switch } from "@ctrl-ui/react/ui/switch";
import { useId } from "react";
import type { PreferenceKey } from "@/features/account/lib/notification-options";
import { OptionRow } from "@/features/project/components/option-row";

interface SwitchRowProps {
  hint: string;
  isDisabled?: boolean;
  isOn: boolean;
  label: string;
  onChange: (isOn: boolean) => void;
}

export function SwitchRow({
  hint,
  isDisabled,
  isOn,
  label,
  onChange,
}: SwitchRowProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <OptionRow hint={hint} hintId={hintId} htmlFor={id} label={label}>
      <Switch
        aria-describedby={hintId}
        checked={isOn}
        disabled={isDisabled}
        id={id}
        onCheckedChange={onChange}
      />
    </OptionRow>
  );
}

interface PreferenceSwitchesProps {
  isDisabled?: boolean;
  onChange: (key: PreferenceKey, isOn: boolean) => void;
  options: readonly { hint: string; key: PreferenceKey; label: string }[];
  /** Nothing yet while they load. Every preference is on until turned off. */
  values: Partial<Record<PreferenceKey, boolean>> | undefined;
}

export function PreferenceSwitches({
  isDisabled,
  onChange,
  options,
  values,
}: PreferenceSwitchesProps) {
  return (
    <div className="flex flex-col gap-4">
      {options.map((option) => (
        <SwitchRow
          hint={option.hint}
          isDisabled={isDisabled}
          isOn={values?.[option.key] ?? true}
          key={option.key}
          label={option.label}
          onChange={(isOn) => onChange(option.key, isOn)}
        />
      ))}
    </div>
  );
}
