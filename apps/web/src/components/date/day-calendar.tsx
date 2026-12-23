import { Calendar } from "@ctrl-ui/react/ui/calendar";

/**
 * A square of the reader's own calendar. It is never a number: a stored number
 * is either a day without a time (`dateOfDay`, `dayOfDate`) or a moment
 * (`new Date`, `getTime`), and whoever holds it has to say which.
 */
export interface DayCalendarProps {
  className?: string;
  /** The first day that can be picked. */
  from?: Date;
  onPick: (day: Date) => void;
  value: Date | null;
}

/** A month to pick one day from. The day that is picked stays picked. */
export function DayCalendar({
  className,
  from,
  onPick,
  value,
}: DayCalendarProps) {
  const selected = value ?? undefined;
  return (
    <Calendar
      className={className}
      defaultMonth={selected}
      disabled={from && { before: from }}
      mode="single"
      onSelect={onPick}
      required
      selected={selected}
    />
  );
}
