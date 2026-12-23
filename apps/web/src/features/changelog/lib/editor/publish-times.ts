import { dateOfDay } from "@reflet/backend/convex/shared/calendar_day";
import {
  addDays,
  format,
  isAfter,
  nextMonday,
  setHours,
  startOfDay,
} from "date-fns";
import { clockLabel, nearMomentLabel } from "@/lib/moment-label";

/** When people start reading their email. */
const MORNING_HOUR = 9;
const MILESTONE_SOON_DAYS = 400;

export interface PublishTime {
  at: number;
  label: string;
}

export const morningOf = (day: Date | number): number =>
  setHours(startOfDay(day), MORNING_HOUR).getTime();

/** A schedule that passed can't be moved or put back: a new day starts over. */
export const upcoming = (
  at: number | undefined,
  now: number = Date.now()
): number | undefined => (at !== undefined && at > now ? at : undefined);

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
    const at = morningOf(dateOfDay(milestone.targetDate));
    if (isAfter(at, now) && at < addDays(now, MILESTONE_SOON_DAYS).getTime()) {
      times.push({
        at,
        label: `With ${milestone.name}, ${nearMomentLabel(at, now)}`,
      });
    }
  }
  times.push({
    at: morningOf(tomorrow),
    label: `Tomorrow at ${clockLabel(morningOf(tomorrow))}`,
  });
  if (morningOf(monday) !== morningOf(tomorrow)) {
    times.push({
      at: morningOf(monday),
      label: `${format(monday, "EEEE")} at ${clockLabel(morningOf(monday))}`,
    });
  }
  return times;
}

const HALF_OF_DAY = /[AP]M$/;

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
      time: new Date(at)
        .toLocaleString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          timeZone,
          weekday: "short",
        })
        .replace(HALF_OF_DAY, (half) => half.toLowerCase()),
    })
  );
};
