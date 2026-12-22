"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Calendar } from "@ctrl-ui/react/ui/calendar";
import { Field, FieldControl, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Text } from "@ctrl-ui/react/ui/typography";
import { format, startOfDay } from "date-fns";
import { useState } from "react";
import {
  combineDayAndTime,
  timesElsewhere,
} from "@/features/changelog/lib/editor/publish-times";
import { timeLabel } from "@/features/changelog/lib/releases/release-copy";

const DEFAULT_TIME = "09:00";

interface PickTimeDialogProps {
  onOpenChange: (isOpen: boolean) => void;
  onPick: (at: number) => void;
  open: boolean;
  value: number | null;
}

/** The same moment on other clocks, so nobody is woken up by an email. */
function Elsewhere({ at }: { at: number }) {
  return (
    <dl aria-label="The same moment elsewhere" className="flex flex-col gap-1">
      {timesElsewhere(at).map(({ city, time }) => (
        <div className="flex justify-between gap-4" key={city}>
          <Text as="dt" size="label" tone="muted">
            {city}
          </Text>
          <Text as="dd" numeric size="label">
            {time}
          </Text>
        </div>
      ))}
    </dl>
  );
}

function PickTimeForm({
  onOpenChange,
  onPick,
  value,
}: Omit<PickTimeDialogProps, "open">) {
  const [openedAt] = useState(() => Date.now());
  const [day, setDay] = useState<Date | undefined>(
    value === null ? undefined : new Date(value)
  );
  const [time, setTime] = useState(
    value === null ? DEFAULT_TIME : format(value, "HH:mm")
  );
  const at = combineDayAndTime(day, time);
  const isPast = at !== undefined && at <= openedAt;

  return (
    <>
      <ResponsiveDialogBody className="flex flex-col gap-6 sm:flex-row">
        <Calendar
          className="max-sm:self-center"
          defaultMonth={day}
          disabled={(date) => date < startOfDay(openedAt)}
          mode="single"
          onSelect={setDay}
          selected={day}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <Field>
            <FieldLabel>Time</FieldLabel>
            <FieldControl
              render={
                <Input
                  onChange={(event) => setTime(event.target.value)}
                  type="time"
                  value={time}
                />
              }
            />
          </Field>
          <Text
            as="p"
            role="status"
            size="label"
            tone={isPast ? "danger" : "muted"}
          >
            {isPast
              ? "That moment has passed. Pick a later one."
              : `Your time, ${Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_", " ")}.`}
          </Text>
          {at === undefined || isPast ? null : <Elsewhere at={at} />}
        </div>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
        <Button
          disabled={at === undefined || isPast}
          onClick={() => {
            if (at !== undefined) {
              onPick(at);
              onOpenChange(false);
            }
          }}
          variant="solid"
        >
          {at === undefined || isPast ? "Use this time" : timeLabel(at)}
        </Button>
      </ResponsiveDialogFooter>
    </>
  );
}

export function PickTimeDialog({ open, ...form }: PickTimeDialogProps) {
  return (
    <ResponsiveDialog onOpenChange={form.onOpenChange} open={open}>
      <ResponsiveDialogContent className="sm:max-w-xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            When should it go online?
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <PickTimeForm {...form} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
