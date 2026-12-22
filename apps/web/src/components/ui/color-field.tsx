"use client";

import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerHue,
  ColorPickerInput,
  ColorPickerTrigger,
} from "@ctrl-ui/react/ui/color-picker";

interface ColorFieldProps {
  describedBy?: string;
  disabled?: boolean;
  id: string;
  /** What gets the color, e.g. "Button color". */
  label: string;
  onValueChange: (value: string) => void;
  value: string;
}

/** A swatch and its hex code: press one, type the other. */
export function ColorField({
  describedBy,
  disabled = false,
  id,
  label,
  onValueChange,
  value,
}: ColorFieldProps) {
  return (
    <ColorPicker
      disabled={disabled}
      format="hex"
      onValueChange={onValueChange}
      value={value}
    >
      <ColorPickerTrigger aria-label={`Pick the ${label.toLowerCase()}`} />
      <ColorPickerInput
        aria-describedby={describedBy}
        aria-label={label}
        className="w-26"
        id={id}
      />
      <ColorPickerContent>
        <ColorPickerArea />
        <ColorPickerHue />
      </ColorPickerContent>
    </ColorPicker>
  );
}
