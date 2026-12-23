"use client";

import type { QuestionConfig, RatingStyle } from "@reflet/survey-core";
import { RATING_STYLES, ratingRange } from "@reflet/survey-core";
import type { SelectOption } from "@/features/surveys/components/editor/fields/select-field";
import { SelectField } from "@/features/surveys/components/editor/fields/select-field";

const asOptions = (values: readonly number[]): SelectOption<number>[] =>
  values.map((value) => ({ label: String(value), value }));

const LOWEST = asOptions([0, 1]);
const HIGHEST = asOptions([3, 4, 5, 6, 7, 8, 9, 10]);

/** Emoji faces only exist for 3- and 5-point scales. */
const EMOJI_SCALE_SIZES = new Set([3, 5]);

const STYLE_LABELS: Record<RatingStyle, string> = {
  emoji: "Faces",
  number: "Numbers",
  star: "Stars",
};

interface RatingScaleFieldsProps {
  config: QuestionConfig | undefined;
  onSave: (changes: QuestionConfig) => void;
}

export function RatingScaleFields({ config, onSave }: RatingScaleFieldsProps) {
  const { max, min } = ratingRange(config);
  const style = config?.ratingStyle ?? "number";
  const canUseFaces = EMOJI_SCALE_SIZES.has(max - min + 1);

  const saveRange = (minValue: number, maxValue: number) => {
    const losesFaces =
      style === "emoji" && !EMOJI_SCALE_SIZES.has(maxValue - minValue + 1);
    onSave({
      maxValue,
      minValue,
      ...(losesFaces ? { ratingStyle: "number" } : {}),
    });
  };

  return (
    <div className="grid grid-cols-[1fr_1fr_1.6fr] gap-3">
      <SelectField
        label="From"
        onChange={(value) => saveRange(value, max)}
        options={LOWEST}
        value={min}
      />
      <SelectField
        label="To"
        onChange={(value) => saveRange(min, value)}
        options={HIGHEST}
        value={max}
      />
      <SelectField
        label="Drawn as"
        onChange={(ratingStyle) => onSave({ ratingStyle })}
        options={RATING_STYLES.map((value) => ({
          isDisabled: value === "emoji" && !canUseFaces,
          label: STYLE_LABELS[value],
          value,
        }))}
        value={style}
      />
    </div>
  );
}
