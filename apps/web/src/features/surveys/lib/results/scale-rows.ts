import { ratingRange } from "@reflet/survey-core";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import { orWords } from "@/features/surveys/lib/results/numbers";

export type ScaleTone = "high" | "low" | "middle";

export interface ScaleRow {
  count: number;
  /** What the end of the scale means, e.g. "Very easy". */
  endLabel: string | null;
  tone: ScaleTone;
  value: number;
}

const HIGH_FROM = 0.6;
const LOW_UNTIL = 0.4;

/** Olive for the top two fifths of the scale, ochre for the bottom two. */
const toneOf = (value: number, min: number, max: number): ScaleTone => {
  const position = max > min ? (value - min) / (max - min) : 1;
  if (position > HIGH_FROM) {
    return "high";
  }
  return position < LOW_UNTIL ? "low" : "middle";
};

/** The best answer first, the way people read a rating. */
export const scaleRows = (
  question: Pick<ResultQuestion, "config">,
  stat: Pick<QuestionStat, "distribution">
): ScaleRow[] => {
  const { max, min } = ratingRange(question.config);
  return (stat.distribution ?? [])
    .map(({ count, label }) => {
      const value = Number(label);
      const ends = new Map([
        [min, question.config?.minLabel],
        [max, question.config?.maxLabel],
      ]);
      return {
        count,
        endLabel: ends.get(value) ?? null,
        tone: toneOf(value, min, max),
        value,
      };
    })
    .toReversed();
};

/** "4 or 5", "5 or more", "5": the top of the scale in words. */
export const highWords = (rows: readonly ScaleRow[]): string => {
  const highs = rows
    .filter((row) => row.tone === "high")
    .map((row) => row.value);
  const [top] = highs;
  if (highs.length <= 1) {
    return String(top ?? "");
  }
  return highs.length === 2
    ? orWords(highs.toReversed().map(String))
    : `${highs.at(-1)} or more`;
};

export const highCount = (rows: readonly ScaleRow[]): number =>
  rows
    .filter((row) => row.tone === "high")
    .reduce((sum, row) => sum + row.count, 0);
