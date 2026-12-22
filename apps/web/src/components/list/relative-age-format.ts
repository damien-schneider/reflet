const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;
const MONTH_MS = 30 * DAY_MS;
const YEAR_MS = 365 * DAY_MS;

/** Weeks stay readable until the fifth; after that months say it better. */
const WEEKS_UNTIL_MS = 5 * WEEK_MS;

const AGE_STEPS = [
  { from: YEAR_MS, short: "y", size: YEAR_MS, unit: "year" },
  { from: WEEKS_UNTIL_MS, short: "mo", size: MONTH_MS, unit: "month" },
  { from: WEEK_MS, short: "w", size: WEEK_MS, unit: "week" },
  { from: DAY_MS, short: "d", size: DAY_MS, unit: "day" },
  { from: HOUR_MS, short: "h", size: HOUR_MS, unit: "hour" },
  { from: MINUTE_MS, short: "m", size: MINUTE_MS, unit: "minute" },
] as const;

const LONG_FORMAT = new Intl.RelativeTimeFormat("en", { numeric: "always" });
const FULL_DATE_FORMAT = new Intl.DateTimeFormat("en", {
  dateStyle: "full",
  timeStyle: "short",
});
/** The server does not know the reader's time zone, so it shows a UTC day. */
const SERVER_DATE_FORMAT = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

/** As wide as an age, so a column of them stays still when the age arrives. */
const SHORT_SERVER_DATE_FORMAT = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export interface RelativeAgeText {
  long: string;
  short: string;
}

export function formatRelativeAge(at: number, now: number): RelativeAgeText {
  const elapsed = now - at;
  const step = AGE_STEPS.find((candidate) => elapsed >= candidate.from);
  if (!step) {
    return { long: "just now", short: "now" };
  }
  const amount = Math.floor(elapsed / step.size);
  return {
    long: LONG_FORMAT.format(-amount, step.unit),
    short: `${amount}${step.short}`,
  };
}

export function formatFullDate(at: number): string {
  return FULL_DATE_FORMAT.format(at);
}

export function formatServerDate(at: number): string {
  return SERVER_DATE_FORMAT.format(at);
}

export function formatShortServerDate(at: number): string {
  return SHORT_SERVER_DATE_FORMAT.format(at);
}
