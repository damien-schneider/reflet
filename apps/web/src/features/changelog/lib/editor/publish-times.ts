import {
  addDays,
  format,
  isAfter,
  nextMonday,
  setHours,
  startOfDay,
} from "date-fns";
import { timeLabel } from "@/features/changelog/lib/releases/release-copy";

/** When people start reading their email. */
const MORNING_HOUR = 9;
const MILESTONE_SOON_DAYS = 400;

export interface PublishTime {
  at: number;
  label: string;
}

const morningOf = (day: Date | number): number =>
  setHours(startOfDay(day), MORNING_HOUR).getTime();

interface PlannedMilestone {
  name: string;
  targetDate?: number;
}

/** The moments worth one click. The milestone's own day comes first. */
export function suggestedTimes(
  now: number,
  milestone?: PlannedMilestone | null
): PublishTime[] {
  const tomorrow = addDays(now, 1);
  const monday = nextMonday(now);
  const times: PublishTime[] = [];
  if (milestone?.targetDate !== undefined) {
    const at = morningOf(milestone.targetDate);
    if (isAfter(at, now) && at < addDays(now, MILESTONE_SOON_DAYS).getTime()) {
      times.push({
        at,
        label: `With ${milestone.name}, ${timeLabel(at, now)}`,
      });
    }
  }
  times.push({
    at: morningOf(tomorrow),
    label: `Tomorrow at ${format(morningOf(tomorrow), "h:mm aaa")}`,
  });
  if (morningOf(monday) !== morningOf(tomorrow)) {
    times.push({
      at: morningOf(monday),
      label: `${format(monday, "EEEE")} at ${format(morningOf(monday), "h:mm aaa")}`,
    });
  }
  return times;
}

/** "09:30" on a day, or undefined while either is missing. */
export function combineDayAndTime(
  day: Date | undefined,
  time: string
): number | undefined {
  const [hours = Number.NaN, minutes = Number.NaN] = time
    .split(":")
    .map(Number);
  if (!day || Number.isNaN(hours) || Number.isNaN(minutes)) {
    return;
  }
  const moment = new Date(day);
  moment.setHours(hours, minutes, 0, 0);
  return moment.getTime();
}

const CITIES = [
  { city: "San Francisco", timeZone: "America/Los_Angeles" },
  { city: "New York", timeZone: "America/New_York" },
  { city: "London", timeZone: "Europe/London" },
  { city: "Paris", timeZone: "Europe/Paris" },
  { city: "Tokyo", timeZone: "Asia/Tokyo" },
] as const;

/** The same moment on the clocks of readers elsewhere. */
export const timesElsewhere = (
  at: number
): { city: string; time: string }[] => {
  const own = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return CITIES.filter(({ timeZone }) => timeZone !== own).map(
    ({ city, timeZone }) => ({
      city,
      time: new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone,
        weekday: "short",
      }).format(at),
    })
  );
};
