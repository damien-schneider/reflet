"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import type { ReactElement } from "react";
import { useState } from "react";
import type { DayCalendarProps } from "@/components/date/day-calendar";
import { DayCalendar } from "@/components/date/day-calendar";

export interface DayPopoverProps
  extends Pick<DayCalendarProps, "from" | "value"> {
  /** The button that opens the calendar. */
  children: ReactElement;
  /** What having no date is called. Without it the day can't be taken away. */
  emptyLabel?: string;
  onPick: (day: number | null) => void;
}

/** A calendar behind a button. Picking a day closes it. */
export function DayPopover({
  children,
  emptyLabel,
  from,
  onPick,
  value,
}: DayPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pick = (day: number | null) => {
    setIsOpen(false);
    onPick(day);
  };
  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger render={children} />
      <PopoverContent
        align="start"
        aria-label="Choose a day"
        className="w-auto"
        padding="none"
      >
        <DayCalendar from={from} onPick={pick} value={value} />
        {emptyLabel === undefined || value === null ? null : (
          <div className="flex flex-col px-3 pb-3">
            <Button onClick={() => pick(null)} variant="ghost">
              {emptyLabel}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
