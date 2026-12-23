import { DAY_MS } from "./utc_time";

/*
 * A day without a time, such as the date of a milestone or the due date of a
 * request. It is stored as its midnight in UTC, so it is the same day for every
 * reader. The first rows hold the midnight of the clock they were picked on:
 * the nearest UTC midnight is the day that was meant, from UTC-11 to UTC+12.
 */

/** The day a value stands for, as its midnight in UTC. */
export function storedDay(value: number): number;
export function storedDay(value: number | undefined): number | undefined;
export function storedDay(value: number | undefined): number | undefined {
  return value === undefined
    ? undefined
    : Math.floor((value + DAY_MS / 2) / DAY_MS) * DAY_MS;
}

/** The day a date shows on the reader's own clock, ready to be stored. */
export const dayOfDate = (date: Date): number =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

/** Where the reader's own calendar shows a stored day. */
export const dateOfDay = (day: number): Date => {
  const utc = new Date(storedDay(day));
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};

/** 0 is today, by the reader's own calendar. Below 0 the whole day has passed. */
export const daysFromToday = (day: number, now: number = Date.now()): number =>
  (storedDay(day) - dayOfDate(new Date(now))) / DAY_MS;

const HALF_A_YEAR = 180;

/** "Jan 8", with the year only when it could be mistaken for another. */
export const plannedDayLabel = (
  day: number,
  now: number = Date.now()
): string => {
  const isNear = Math.abs(daysFromToday(day, now)) <= HALF_A_YEAR;
  return new Date(storedDay(day)).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    ...(isNear ? {} : { year: "numeric" }),
  });
};
