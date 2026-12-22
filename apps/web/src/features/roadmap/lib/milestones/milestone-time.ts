import { differenceInCalendarDays, format } from "date-fns";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import { countOf } from "@/lib/count-words";
import { nearDayLabel } from "@/lib/moment-label";

/** Three answers to "when": everybody understands them. */
export const HORIZONS = ["now", "next", "later"] as const;

export type Horizon = (typeof HORIZONS)[number];

export const HORIZON_LABELS: Record<Horizon, string> = {
  later: "Later",
  next: "Next",
  now: "Now",
};

type StoredHorizon = BoardMilestone["timeHorizon"];

const HORIZON_OF: Record<StoredHorizon, Horizon> = {
  future: "later",
  half_year: "next",
  next_month: "now",
  next_quarter: "next",
  next_year: "later",
  now: "now",
};

/** What the API and the CLI call the same three answers. */
export const STORED_HORIZON: Record<Horizon, StoredHorizon> = {
  later: "future",
  next: "next_quarter",
  now: "now",
};

const NOW_DAYS = 45;
const NEXT_DAYS = 180;

const daysUntil = (at: number, now: number): number =>
  differenceInCalendarDays(at, now);

/** A date answers "when" better than the group somebody picked months ago. */
export function horizonOf(
  {
    targetDate,
    timeHorizon,
  }: Pick<BoardMilestone, "targetDate" | "timeHorizon">,
  now = Date.now()
): Horizon {
  if (targetDate === undefined) {
    return HORIZON_OF[timeHorizon];
  }
  const days = daysUntil(targetDate, now);
  if (days <= NOW_DAYS) {
    return "now";
  }
  return days <= NEXT_DAYS ? "next" : "later";
}

const DAYS_IN_MONTH = 30.4;
const MAX_DAYS_SPELLED = 60;

export interface DueText {
  isLate: boolean;
  text: string;
}

/** "in 17 days", "tomorrow", "3 days late". */
export function dueText(targetDate: number, now = Date.now()): DueText {
  const days = daysUntil(targetDate, now);
  if (days < 0) {
    const late = days === -1 ? "1 day late" : `${-days} days late`;
    return { isLate: true, text: late };
  }
  if (days <= 1) {
    return { isLate: false, text: days === 0 ? "today" : "tomorrow" };
  }
  const text =
    days > MAX_DAYS_SPELLED
      ? `in ${Math.round(days / DAYS_IN_MONTH)} months`
      : `in ${days} days`;
  return { isLate: false, text };
}

const byDate = (a: BoardMilestone, b: BoardMilestone): number =>
  (a.targetDate ?? Number.POSITIVE_INFINITY) -
    (b.targetDate ?? Number.POSITIVE_INFINITY) || a.order - b.order;

export interface MilestoneGroup {
  id: Horizon | "shipped";
  label: string;
  milestones: BoardMilestone[];
}

/** Now, Next and Later, then what shipped, latest first. No empty groups. */
export function groupMilestones(
  milestones: readonly BoardMilestone[],
  now = Date.now()
): MilestoneGroup[] {
  const open = milestones.filter(({ status }) => status === "active");
  const shipped = milestones
    .filter(({ status }) => status === "completed")
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const groups: MilestoneGroup[] = [
    ...HORIZONS.map((id) => ({
      id,
      label: HORIZON_LABELS[id],
      milestones: open
        .filter((milestone) => horizonOf(milestone, now) === id)
        .sort(byDate),
    })),
    { id: "shipped", label: "Shipped", milestones: shipped },
  ];
  return groups.filter((group) => group.milestones.length > 0);
}

/** The sentence under the page title. */
export function milestonesSentence(
  milestones: readonly BoardMilestone[],
  now = Date.now()
): string {
  const open = milestones.filter(({ status }) => status === "active");
  if (open.length === 0) {
    return "Group requests that ship together, and see if they make the date.";
  }
  const count = `${countOf(open.length, "milestone is", "milestones are")} open.`;
  const [next] = open
    .filter(({ targetDate }) => targetDate !== undefined)
    .sort(byDate);
  if (next?.targetDate === undefined) {
    return count;
  }
  const { isLate, text } = dueText(next.targetDate, now);
  return isLate
    ? `${count} ${next.name} is ${text}.`
    : `${count} ${next.name} is due ${text}, on ${nearDayLabel(next.targetDate, now)}.`;
}

const DATE_FIELD = "yyyy-MM-dd";
const DATE_FIELD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Between a timestamp and what a date field holds, in local time. */
export const toDateField = (at: number | undefined): string =>
  at === undefined ? "" : format(at, DATE_FIELD);

export function fromDateField(value: string): number | undefined {
  const match = DATE_FIELD_PATTERN.exec(value);
  if (!match) {
    return;
  }
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day)).getTime();
}
