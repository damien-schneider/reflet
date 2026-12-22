import {
  differenceInCalendarDays,
  format,
  isSameDay,
  isSameYear,
  subDays,
} from "date-fns";

/** "Mar 2", and "Oct 12, 2025" once the year is another one. */
export const dayLabel = (at: number, now: number = Date.now()): string =>
  format(at, isSameYear(at, now) ? "MMM d" : "MMM d, yyyy");

const HALF_A_YEAR = 180;

/** For a plan: "Jan 8", with the year only when it could be mistaken for another. */
export const nearDayLabel = (at: number, now: number = Date.now()): string => {
  const isNear = Math.abs(differenceInCalendarDays(at, now)) <= HALF_A_YEAR;
  return format(at, isNear ? "MMM d" : "MMM d, yyyy");
};

/** "Today, 9:41", "Yesterday, 18:20", then the day. */
export const momentLabel = (at: number, now: number = Date.now()): string => {
  if (isSameDay(at, now)) {
    return `Today, ${format(at, "H:mm")}`;
  }
  return isSameDay(at, subDays(now, 1))
    ? `Yesterday, ${format(at, "H:mm")}`
    : dayLabel(at, now);
};
