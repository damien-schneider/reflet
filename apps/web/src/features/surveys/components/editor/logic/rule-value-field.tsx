"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { NativeSelect } from "@ctrl-ui/react/ui/native-select";
import type { RuleValue } from "@reflet/survey-core";
import { useAutosavedText } from "@/features/surveys/hooks/editor/use-autosaved-text";
import type { RuleValueOption } from "@/features/surveys/lib/flow/rules";
import type { QuestionRule } from "@/store/surveys";

interface RuleValueFieldProps {
  label: string;
  onChange: (value: RuleValue) => void;
  /** `null` when people type their answer, so any text can be looked for. */
  options: readonly RuleValueOption[] | null;
  value: QuestionRule["value"];
}

export function RuleValueField({
  label,
  onChange,
  options,
  value,
}: RuleValueFieldProps) {
  return options === null ? (
    <RuleTextField
      label={label}
      onChange={onChange}
      value={typeof value === "string" ? value : ""}
    />
  ) : (
    <RuleValueSelect
      label={label}
      onChange={onChange}
      options={options}
      value={value}
    />
  );
}

function RuleTextField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  const text = useAutosavedText(value, onChange);
  return (
    <Input
      aria-label={label}
      className="min-w-0"
      onBlur={text.onBlur}
      onChange={(event) => text.onChange(event.target.value)}
      placeholder="a word"
      value={text.value}
    />
  );
}

function RuleValueSelect({
  label,
  onChange,
  options,
  value,
}: RuleValueFieldProps & { options: readonly RuleValueOption[] }) {
  const selectedIndex = options.findIndex((option) => option.value === value);
  const isMissing = selectedIndex === -1;
  return (
    <NativeSelect
      aria-label={label}
      className="min-w-0"
      onChange={(event) => {
        const option = options[Number(event.target.value)];
        if (option) {
          onChange(option.value);
        }
      }}
      value={isMissing ? "" : String(selectedIndex)}
    >
      {isMissing ? (
        <option disabled value="">
          Pick one
        </option>
      ) : null}
      {options.map((option, index) => (
        <option key={option.label} value={String(index)}>
          {option.label}
        </option>
      ))}
    </NativeSelect>
  );
}
