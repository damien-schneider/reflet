import type { QuestionStats } from "@/features/surveys/lib/flow/model";
import { countText } from "@/lib/count-words";

/** Two words of one fact stay on one line of a card. */
const together = (count: number, words: string): string =>
  `${countText(count)} ${words}`.replaceAll(" ", "\u00a0");

/** "Reached 57 · 4 left here · 2 still answering". Nothing before the first answer. */
export const reachWords = (stats: QuestionStats | undefined): string | null => {
  if (!stats) {
    return null;
  }
  return [
    `Reached\u00a0${countText(stats.reached)}`,
    stats.left > 0 ? together(stats.left, "left here") : null,
    stats.stillAnswering > 0
      ? together(stats.stillAnswering, "still answering")
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
};

export const startedWords = (started: number | null): string | null =>
  started === null ? null : `${countText(started)} started`;

export const finishedWords = (finished: number | null): string | null =>
  finished === null ? null : `${countText(finished)} finished here`;
