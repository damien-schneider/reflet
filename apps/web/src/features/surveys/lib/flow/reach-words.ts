import type { QuestionStats } from "@/features/surveys/lib/flow/model";
import { countText } from "@/lib/count-words";

/** "Reached 57 · 4 left here". Nothing before the first answer. */
export const reachWords = (stats: QuestionStats | undefined): string | null => {
  if (!stats) {
    return null;
  }
  const reached = `Reached ${countText(stats.reached)}`;
  return stats.dropOffs > 0
    ? `${reached} · ${countText(stats.dropOffs)} left here`
    : reached;
};

export const startedWords = (started: number | null): string | null =>
  started === null ? null : `${countText(started)} started`;

export const finishedWords = (finished: number | null): string | null =>
  finished === null ? null : `${countText(finished)} finished here`;
