import { countOf } from "@/lib/count-words";

/** From here on the number stands out. */
const SOON_DAYS = 3;

export const isGoneSoon = (days: number): boolean => days <= SOON_DAYS;

/** "12 days left". The nightly clean-up takes what has none left. */
export const daysLeftText = (days: number): string => {
  if (days < 1) {
    return "Gone today";
  }
  return countOf(days, "day left", "days left");
};
