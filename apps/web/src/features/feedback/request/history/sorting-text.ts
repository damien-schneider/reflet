import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { momentLabel } from "@/lib/moment-label";

export type SortingRun = FunctionReturnType<
  typeof api.feedback.triage_runs.list
>[number];

export const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** The server keeps its reasons as sentences for the log. These are for people. */
const AUDIENCE_REASONS = [
  {
    starts: "Preserved",
    text: "It left who can see it as it was: a person decided that, or nothing was waiting.",
  },
  {
    starts: "Held pending",
    text: "It waits for approval, because it reads like spam or a test.",
  },
  {
    starts: "Automatically approved",
    text: "It was published right away. Your workspace doesn’t ask for approval.",
  },
  {
    starts: "Kept pending",
    text: "It waits for approval. Your workspace asks for that on every request.",
  },
  {
    starts: "Left pending",
    text: "It waits for approval, because your team replied to it and replies go public with their request.",
  },
] as const;

export const audienceReason = (decision: string | undefined): string | null =>
  AUDIENCE_REASONS.find(({ starts }) => decision?.startsWith(starts))?.text ??
  null;

type Suggestion = NonNullable<SortingRun["suggestions"]>[number];

const OUTCOMES: Record<Suggestion["outcome"], string> = {
  applied: "added",
  below_threshold: "not sure enough",
  human: "chosen by a person",
  not_selected: "others fit better",
  refused: "taken off by a person",
};

const NOW: Record<string, string> = {
  "Applied by JEV": "still on it",
  "Confirmed or corrected by a teammate": "now chosen by a person",
  "Refused by a teammate": "now taken off by a person",
};

/** "82%, added, still on it". */
export const suggestionText = (
  { outcome, probability, tagId }: Suggestion,
  run: Pick<SortingRun, "currentSuggestions">
): string => {
  const current = run.currentSuggestions.find(
    (suggestion) => suggestion.tagId === tagId
  );
  const now = current ? NOW[current.currentOutcome] : undefined;
  return [percent(probability), OUTCOMES[outcome], now]
    .filter(Boolean)
    .join(", ");
};

const STATUS: Record<SortingRun["status"], string> = {
  completed: "Sorted",
  failed: "Couldn’t sort",
  running: "Sorting now, started",
  stale: "Set aside after an edit",
};

/** "Sorted today, 9:41". */
export const runTitle = (
  { completedAt, startedAt, status }: SortingRun,
  now: number = Date.now()
): string => {
  const moment = momentLabel(completedAt ?? startedAt, now);
  return `${STATUS[status]} ${moment.replace("Today", "today").replace("Yesterday", "yesterday")}`;
};

/** The rules of a run, in one sentence each. */
export const ruleSentences = ({
  thresholds: { clarification, junk, maxTags, tag },
}: Pick<SortingRun, "thresholds">): string[] => [
  `Adds a tag from ${percent(tag)}, up to ${maxTags} tags.`,
  `Says “ask for more” from ${percent(clarification)}.`,
  `Holds it for approval from ${percent(junk)} spam.`,
];
