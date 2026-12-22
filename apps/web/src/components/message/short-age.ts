const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const STEPS = [
  [YEAR, "y"],
  [MONTH, "mo"],
  [WEEK, "w"],
  [DAY, "d"],
  [HOUR, "h"],
  [MINUTE, "m"],
] as const;

/** "2h", "3d", "2w". Short enough to sit after a name. */
export const formatShortAge = (sentAt: number, now: number): string => {
  const age = now - sentAt;
  const step = STEPS.find(([length]) => age >= length);
  return step ? `${Math.floor(age / step[0])}${step[1]}` : "now";
};
