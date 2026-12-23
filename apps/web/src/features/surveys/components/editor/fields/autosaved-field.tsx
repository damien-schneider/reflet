"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { Label } from "@ctrl-ui/react/ui/label";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import type { FocusEvent } from "react";
import { useId } from "react";
import { OptionalMark } from "@/components/ui/form/form-field";
import { useAutosavedText } from "@/features/surveys/hooks/editor/use-autosaved-text";
import { takeFocus } from "@/lib/take-focus";

interface AutosavedFieldProps {
  /** Takes the cursor with its words selected, ready to be typed over. */
  isFresh?: boolean;
  isMultiline?: boolean;
  isOptional?: boolean;
  label: string;
  onSave: (text: string) => void;
  placeholder?: string;
  saved: string;
}

const selectAll = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) =>
  event.target.select();

export function AutosavedField({
  isFresh = false,
  isMultiline = false,
  isOptional = false,
  label,
  onSave,
  placeholder,
  saved,
}: AutosavedFieldProps) {
  const id = useId();
  const { onBlur, onChange, value } = useAutosavedText(saved, onSave);
  const props = {
    ref: isFresh ? takeFocus : undefined,
    id,
    onBlur,
    onFocus: isFresh ? selectAll : undefined,
    placeholder,
    value,
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>
        <span>
          {label}
          {isOptional ? <OptionalMark /> : null}
        </span>
      </Label>
      {isMultiline ? (
        <Textarea
          {...props}
          onChange={(event) => onChange(event.target.value)}
          rows={2}
        />
      ) : (
        <Input {...props} onChange={(event) => onChange(event.target.value)} />
      )}
    </div>
  );
}
