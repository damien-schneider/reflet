import { Calendar } from "@ctrl-ui/react/ui/calendar";
import { startOfDay } from "date-fns";

export interface DayCalendarProps {
  className?: string;
  /** The first day that can be picked. */
  from?: number;
  /** A day is its midnight, on the reader's own clock. */
  onPick: (day: number) => void;
  value: number | null;
}

/** A month to pick one day from. The day that is picked stays picked. */
export function DayCalendar({
  className,
  from,
  onPick,
  value,
}: DayCalendarProps) {
  const selected = value === null ? undefined : new Date(value);
  return (
    <Calendar
      className={className}
      defaultMonth={selected}
      disabled={from === undefined ? undefined : { before: startOfDay(from) }}
      mode="single"
      onSelect={(day) => onPick(day.getTime())}
      required
      selected={selected}
    />
  );
}
