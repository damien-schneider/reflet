import {
  dayOfDate,
  plannedDayLabel,
} from "@reflet/backend/convex/shared/calendar_day";
import { format, isSameDay, isSameYear, subDays } from "date-fns";

/*
 * The one home for moments, in the reader's own time zone. Status figures are
 * the exception: they are UTC, see components/status/uptime. A day without a
 * time is no moment: read it with calendar_day of the backend.
 */

/** "Mar 2", and "Oct 12, 2025" once the year is another one. */
export const dayLabel = (at: number, now: number = Date.now()): string =>
  format(at, isSameYear(at, now) ? "MMM d" : "MMM d, yyyy");

/** "Oct 12, 2025", for a day that must not depend on today. */
export const dayWithYearLabel = (at: Date | number): string =>
  format(at, "MMM d, yyyy");

/** "October 12, 2025", where a day is part of a sentence. */
export const longDayLabel = (at: number): string => format(at, "MMMM d, yyyy");

/** The day of a planned moment: "Jan 8", or "Jan 8, 2028" when that is far. */
export const nearDayLabel = (at: number, now: number = Date.now()): string =>
  plannedDayLabel(dayOfDate(new Date(at)), now);

/** "9:41 am". */
export const clockLabel = (at: number): string => format(at, "h:mm aaa");

/** "Today, 9:41 am", "Yesterday, 6:20 pm", then the day. */
export const momentLabel = (at: number, now: number = Date.now()): string => {
  if (isSameDay(at, now)) {
    return `Today, ${clockLabel(at)}`;
  }
  return isSameDay(at, subDays(now, 1))
    ? `Yesterday, ${clockLabel(at)}`
    : dayLabel(at, now);
};

/** "Jan 8 at 9:00 am", for a plan. */
export const nearMomentLabel = (at: number, now: number = Date.now()): string =>
  `${nearDayLabel(at, now)} at ${clockLabel(at)}`;

/** "December 22, 2026 at 5:49 pm", behind every shorter time. */
export const fullMomentLabel = (at: number): string =>
  `${longDayLabel(at)} at ${clockLabel(at)}`;
