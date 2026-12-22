"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Calendar } from "@ctrl-ui/react/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import { X } from "@phosphor-icons/react";
import { endOfDay, startOfDay } from "date-fns";
import { useId, useState } from "react";
import { dayWithYearLabel } from "@/lib/moment-label";

interface ScheduleDateFieldProps {
  /** A start counts from midnight, an end runs to the last moment of its day. */
  edge: "end" | "start";
  /** What no date means, e.g. "Right away". */
  emptyLabel: string;
  error?: string;
  label: string;
  onChange: (at: number | null) => void;
  value: number | null;
}

export function ScheduleDateField({
  edge,
  emptyLabel,
  error,
  label,
  onChange,
  value,
}: ScheduleDateFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();

  const pick = (day: Date | undefined) => {
    if (day) {
      onChange((edge === "start" ? startOfDay(day) : endOfDay(day)).getTime());
      setIsOpen(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Text as="span" id={`${id}-label`} size="label" weight="medium">
        {label}
      </Text>
      <div className="flex items-center gap-1">
        <Popover onOpenChange={setIsOpen} open={isOpen}>
          <PopoverTrigger
            render={
              <Button
                aria-describedby={error ? `${id}-error` : undefined}
                aria-invalid={Boolean(error)}
                aria-labelledby={`${id}-label ${id}-button`}
                className="min-w-0 flex-1 justify-start"
                id={`${id}-button`}
                variant="surface"
              >
                {value === null ? emptyLabel : dayWithYearLabel(value)}
              </Button>
            }
          />
          <PopoverContent align="start" className="w-auto" padding="none">
            <Calendar
              mode="single"
              onSelect={pick}
              selected={value === null ? undefined : new Date(value)}
            />
          </PopoverContent>
        </Popover>
        {value === null ? null : (
          <Button
            aria-label={`Clear the ${edge} date`}
            iconOnly
            onClick={() => onChange(null)}
            size="xs"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      {error ? (
        <Text as="p" id={`${id}-error`} size="label" tone="danger">
          {error}
        </Text>
      ) : null}
    </div>
  );
}
