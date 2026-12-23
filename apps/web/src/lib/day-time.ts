import { format, startOfDay } from "date-fns";
import { z } from "zod";

/**
 * A moment while somebody still picks it: a day, by its midnight, and the
 * "09:30" of a time field. Both are on the reader's own clock.
 */
export const dayTime = z.object({
  day: z.number().nullable(),
  time: z.string(),
});

export type DayTime = z.infer<typeof dayTime>;

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const dayTimeOf = (at: number): DayTime => ({
  day: startOfDay(at).getTime(),
  time: format(at, "HH:mm"),
});

/** Null while the day or the time is missing. */
export const momentOf = ({ day, time }: DayTime): number | null => {
  const [, hours, minutes] = TIME.exec(time) ?? [];
  if (day === null || hours === undefined || minutes === undefined) {
    return null;
  }
  return new Date(day).setHours(Number(hours), Number(minutes), 0, 0);
};

/** "Your time, Europe/Paris." */
export const yourTimeLabel = (): string =>
  `Your time, ${Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_", " ")}.`;
