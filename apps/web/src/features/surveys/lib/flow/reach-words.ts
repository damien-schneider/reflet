import type { QuestionStats } from "@/features/surveys/lib/flow/model";

const words = (count: number): string => count.toLocaleString("en-US");

/** "Reached 57 · 4 left here". Nothing before the first answer. */
export const reachWords = (stats: QuestionStats | undefined): string | null => {
  if (!stats) {
    return null;
  }
  const reached = `Reached ${words(stats.reached)}`;
  return stats.dropOffs > 0
    ? `${reached} · ${words(stats.dropOffs)} left here`
    : reached;
};

export const startedWords = (started: number | null): string | null =>
  started === null ? null : `${words(started)} started`;

export const finishedWords = (finished: number | null): string | null =>
  finished === null ? null : `${words(finished)} finished here`;
