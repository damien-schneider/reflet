"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { CaretDown } from "@phosphor-icons/react";
import { useState } from "react";
import { PickTimeDialog } from "@/features/changelog/components/publication/facts/pick-time-dialog";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import { suggestedTimes } from "@/features/changelog/lib/editor/publish-times";
import { timeLabel } from "@/features/changelog/lib/releases/release-copy";
import { useMinute } from "@/hooks/use-minute";

interface PublishTimeProps {
  editing: Pick<ReleaseEditing, "choice" | "publication" | "text">;
  milestone: { name: string; targetDate?: number } | null;
}

/** When it goes online. A scheduled release moves as soon as you pick. */
export function PublishTime({ editing, milestone }: PublishTimeProps) {
  const { choice, publication, text } = editing;
  const [isPicking, setIsPicking] = useState(false);
  const now = useMinute();
  const times = now === null ? [] : suggestedTimes(now, milestone);
  const scheduledAt = text.release?.scheduledPublishAt;
  const label =
    choice.publishAt === null
      ? "When you press publish"
      : timeLabel(choice.publishAt);

  const handlePick = (at: number) => {
    if (scheduledAt === undefined) {
      choice.setPlannedAt(at);
    } else if (at !== scheduledAt) {
      publication.reschedule(scheduledAt, at, choice.announcement);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={publication.isBusy}
          render={
            <Button
              aria-label={`Publishes: ${label}`}
              className="-ms-2 max-w-full [--cui-button-padding-inline:0.5rem]"
              variant="ghost"
            >
              <span className="truncate">{label}</span>
              <CaretDown aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="start">
          {scheduledAt === undefined ? (
            <DropdownMenuItem onClick={() => choice.setPlannedAt(null)}>
              When you press publish
            </DropdownMenuItem>
          ) : null}
          {times.map((time) => (
            <DropdownMenuItem
              key={time.label}
              onClick={() => handlePick(time.at)}
            >
              {time.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setIsPicking(true)}>
            Pick a day and time…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PickTimeDialog
        onOpenChange={setIsPicking}
        onPick={handlePick}
        open={isPicking}
        value={choice.publishAt}
      />
    </>
  );
}
