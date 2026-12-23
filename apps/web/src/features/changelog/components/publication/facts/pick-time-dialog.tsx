"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { Text } from "@ctrl-ui/react/ui/typography";
import { addDays } from "date-fns";
import { useState } from "react";
import { DayCalendar } from "@/components/date/day-calendar";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import {
  morningOf,
  timesElsewhere,
  upcoming,
} from "@/features/changelog/lib/editor/publish-times";
import { dayTimeOf, momentOf, yourTimeLabel } from "@/lib/day-time";
import { nearMomentLabel } from "@/lib/moment-label";

interface PickTimeDialogProps {
  editing: Pick<ReleaseEditing, "choice" | "publication" | "text">;
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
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

const timeProblem = (at: number | null): string | null => {
  if (at === null) {
    return "Say at what time.";
  }
  return at <= Date.now() ? "That moment has passed. Pick a later one." : null;
};

function PickTimeForm({
  editing: { choice, publication, text },
  onDone,
}: Pick<PickTimeDialogProps, "editing"> & { onDone: () => void }) {
  const [openedAt] = useState(() => Date.now());
  const from = upcoming(text.release?.scheduledPublishAt, openedAt);
  const [picked, setPicked] = useState(() =>
    dayTimeOf(from ?? morningOf(addDays(openedAt, 1)))
  );
  const at = momentOf(picked);
  const verb = from === undefined ? "Schedule for" : "Move to";

  return (
    <DialogForm
      failure="Couldn’t schedule the release. Try again."
      onDone={onDone}
      onSubmit={async () => {
        if (at !== null) {
          await publication.setSchedule({
            announcement: choice.announcement,
            from,
            to: at,
          });
        }
      }}
      problems={{ time: timeProblem(at) }}
      submitLabel={at === null ? "Schedule" : `${verb} ${nearMomentLabel(at)}`}
    >
      <div className="flex flex-col gap-6 sm:flex-row">
        <DayCalendar
          className="max-sm:self-center"
          from={new Date(openedAt)}
          onPick={(day) => setPicked({ ...picked, day: day.getTime() })}
          value={picked.day === null ? null : new Date(picked.day)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <FormField hint={yourTimeLabel()} label="Time" name="time">
            <Input
              onChange={(event) =>
                setPicked({ ...picked, time: event.target.value })
              }
              type="time"
              value={picked.time}
            />
          </FormField>
          {at === null ? null : <Elsewhere at={at} />}
        </div>
      </div>
    </DialogForm>
  );
}

/** Any moment, on a calendar. The release is scheduled when it closes. */
export function PickTimeDialog({
  editing,
  onOpenChange,
  open,
}: PickTimeDialogProps) {
  return (
    <FormDialog
      isWide
      onOpenChange={onOpenChange}
      open={open}
      title="When should it go online?"
    >
      <PickTimeForm editing={editing} onDone={() => onOpenChange(false)} />
    </FormDialog>
  );
}
