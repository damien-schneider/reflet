"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Calendar } from "@ctrl-ui/react/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import {
  DetailRow,
  ValueButton,
} from "@/features/feedback/request/details/detail-row";
import type { DetailsChange } from "@/features/feedback/request/details/use-change-details";
import { dueText } from "@/features/roadmap/lib/milestones/milestone-time";
import { nearDayLabel } from "@/lib/moment-label";

interface DueRowProps {
  deadline: number | undefined;
  isAdmin: boolean;
  /** Shipped or closed: a day that passed is not late anymore. */
  isDone: boolean;
  onChange: (change: DetailsChange) => void;
}

function DueValue({ deadline, isDone }: { deadline: number; isDone: boolean }) {
  const { isLate, text } = dueText(deadline);
  return (
    <span suppressHydrationWarning>
      {nearDayLabel(deadline)}
      {isDone ? null : (
        <Text as="span" size="label" tone={isLate ? "warning" : "muted"}>
          , {text}
        </Text>
      )}
    </span>
  );
}

export function DueRow({ deadline, isAdmin, isDone, onChange }: DueRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pick = (change: DetailsChange) => {
    setIsOpen(false);
    onChange(change);
  };
  const value =
    deadline === undefined ? undefined : (
      <DueValue deadline={deadline} isDone={isDone} />
    );
  if (!isAdmin) {
    return <DetailRow label="Due">{value ?? "No date"}</DetailRow>;
  }
  const text =
    deadline === undefined
      ? "No date"
      : `${nearDayLabel(deadline)}, ${dueText(deadline).text}`;
  return (
    <DetailRow label="Due">
      <Popover onOpenChange={setIsOpen} open={isOpen}>
        <PopoverTrigger
          render={
            <ValueButton
              isEmpty={deadline === undefined}
              name="Due"
              valueText={text}
            >
              {value}
            </ValueButton>
          }
        />
        <PopoverContent
          align="start"
          aria-label="Choose a day"
          className="w-auto"
          padding="sm"
        >
          <Calendar
            defaultMonth={
              deadline === undefined ? undefined : new Date(deadline)
            }
            mode="single"
            onSelect={(day) => day && pick({ deadline: day.getTime() })}
            selected={deadline === undefined ? undefined : new Date(deadline)}
          />
          {deadline === undefined ? null : (
            <Button
              className="w-full"
              onClick={() => pick({ clearDeadline: true })}
              variant="ghost"
            >
              No date
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </DetailRow>
  );
}
