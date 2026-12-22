import type {
  UptimeDay,
  UptimeDayKind,
} from "@/components/status/uptime/uptime-days";

export interface UptimeRun {
  end: number;
  kind: UptimeDayKind;
  start: number;
}

/** Neighbouring quiet days become one dotted line, so a year of rows stays light. */
export const toQuietRuns = (days: readonly UptimeDay[]): UptimeRun[] => {
  const runs: UptimeRun[] = [];
  for (const [index, { kind }] of days.entries()) {
    if (kind === "down" || kind === "slow") {
      continue;
    }
    const last = runs.at(-1);
    if (last?.kind === kind && last.end === index - 1) {
      last.end = index;
    } else {
      runs.push({ end: index, kind, start: index });
    }
  }
  return runs;
};

/** Where a day stands on the strip, from the left edge to the right one. */
export const percentAt = (index: number, count: number): string =>
  `${count > 1 ? (index / (count - 1)) * 100 : 100}%`;
