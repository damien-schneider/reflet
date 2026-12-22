export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export const startOfUtcHour = (timestamp: number): number =>
  timestamp - (timestamp % HOUR_MS);

export const startOfUtcDay = (timestamp: number): number =>
  timestamp - (timestamp % DAY_MS);

/** The first of the last `days` UTC days, today included. */
export const firstOfLastUtcDays = (days: number): number =>
  startOfUtcDay(Date.now()) - (days - 1) * DAY_MS;
