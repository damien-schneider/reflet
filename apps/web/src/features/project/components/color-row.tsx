"use client";

import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerHue,
  ColorPickerTrigger,
} from "@ctrl-ui/react/ui/color-picker";
import { Input } from "@ctrl-ui/react/ui/input";
import { useState } from "react";
import { OptionRow } from "@/features/project/components/option-row";
import { toHexColor } from "@/lib/color-utils";

const WRONG_CODE = "Use a code like #3c3c30.";

interface ColorRowProps {
  describedBy?: string;
  disabled?: boolean;
  hint?: string;
  id: string;
  /** What gets the color, e.g. "Button color". */
  label: string;
  /** A six-digit code, or the words in the field while they are not a color. */
  onValueChange: (value: string) => void;
  value: string;
}

/** A setting that is a color: press the swatch, or type the hex code. */
export function ColorRow({
  describedBy,
  disabled = false,
  hint,
  id,
  label,
  onValueChange,
  value,
}: ColorRowProps) {
  // Only while the field has the focus: "#3c3" is shown as it was typed.
  const [typed, setTyped] = useState<string | null>(null);
  const isWrong =
    typed === null && !disabled && toHexColor(value) === undefined;
  const hintId = `${id}-hint`;

  const handleType = (text: string) => {
    setTyped(text);
    onValueChange(toHexColor(text) ?? text);
  };

  return (
    <OptionRow
      error={isWrong ? WRONG_CODE : undefined}
      hint={hint}
      hintId={hintId}
      htmlFor={id}
      label={label}
    >
      <ColorPicker
        disabled={disabled}
        format="hex"
        onValueChange={onValueChange}
        value={value}
      >
        <ColorPickerTrigger aria-label={`Pick the ${label.toLowerCase()}`} />
        <Input
          aria-describedby={
            [hint || isWrong ? hintId : undefined, describedBy]
              .filter(Boolean)
              .join(" ") || undefined
          }
          aria-invalid={isWrong || undefined}
          autoComplete="off"
          className="w-26"
          disabled={disabled}
          id={id}
          onBlur={() => setTyped(null)}
          onChange={(event) => handleType(event.target.value)}
          size="sm"
          spellCheck={false}
          value={typed ?? value}
        />
        <ColorPickerContent>
          <ColorPickerArea />
          <ColorPickerHue />
        </ColorPickerContent>
      </ColorPicker>
    </OptionRow>
  );
}
