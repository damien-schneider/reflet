"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { FormField } from "@/components/ui/form/form-field";

interface SwatchOption {
  /** A CSS color for the dot. */
  fill?: string;
  label: string;
  value: string;
}

interface SwatchSelectFieldProps {
  disabled?: boolean;
  /** Offered first, for "none". Its value is the empty string. */
  emptyLabel?: string;
  label: string;
  name: string;
  onValueChange: (value: string) => void;
  options: readonly SwatchOption[];
  placeholder: string;
  value: string;
}

function OptionContent({ option }: { option: SwatchOption }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {option.fill ? (
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: option.fill }}
        />
      ) : null}
      <span className="truncate">{option.label}</span>
    </span>
  );
}

export function SwatchSelectField({
  disabled,
  emptyLabel,
  label,
  name,
  onValueChange,
  options,
  placeholder,
  value,
}: SwatchSelectFieldProps) {
  const items = [
    ...(emptyLabel ? [{ label: emptyLabel, value: "" }] : []),
    ...options.map((option) => ({ label: option.label, value: option.value })),
  ];
  return (
    <FormField label={label} name={name}>
      <Select
        disabled={disabled}
        items={items}
        onValueChange={(next) => onValueChange(next ?? "")}
        value={value}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {emptyLabel ? <SelectItem value="">{emptyLabel}</SelectItem> : null}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <OptionContent option={option} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}
