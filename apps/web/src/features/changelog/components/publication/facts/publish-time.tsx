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
import {
  suggestedTimes,
  upcoming,
} from "@/features/changelog/lib/editor/publish-times";
import { useMinute } from "@/hooks/use-minute";
import { nearMomentLabel } from "@/lib/moment-label";

const ON_PRESS = "When you press publish";

interface PublishTimeProps {
  editing: Pick<ReleaseEditing, "choice" | "publication" | "text">;
  milestone: { name: string; targetDate?: number } | null;
}

/** When it goes online. Picking a moment is enough: it is scheduled at once. */
export function PublishTime({ editing, milestone }: PublishTimeProps) {
  const { choice, publication, text } = editing;
  const [isPicking, setIsPicking] = useState(false);
  const now = useMinute();
  const times = now === null ? [] : suggestedTimes(now, milestone);
  const scheduledAt = text.release?.scheduledPublishAt;
  const label =
    scheduledAt === undefined ? ON_PRESS : nearMomentLabel(scheduledAt);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={`Publishes: ${label}`}
              className="-ms-2 max-w-full [--cui-button-padding-inline:0.5rem]"
              disabled={publication.isBusy || !choice.isReady}
              focusableWhenDisabled
              variant="ghost"
            >
              <span className="truncate">{label}</span>
              <CaretDown aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="start">
          {scheduledAt === undefined ? null : (
            <DropdownMenuItem
              onClick={() =>
                publication.cancelSchedule(scheduledAt, choice.announcement)
              }
            >
              {ON_PRESS}
            </DropdownMenuItem>
          )}
          {times.map((time) => (
            <DropdownMenuItem
              key={time.label}
              onClick={() =>
                publication.schedule({
                  announcement: choice.announcement,
                  from: upcoming(scheduledAt),
                  to: time.at,
                })
              }
            >
              {time.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => publication.whenTitled(() => setIsPicking(true))}
          >
            Pick a day and time…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PickTimeDialog
        editing={editing}
        onOpenChange={setIsPicking}
        open={isPicking}
      />
    </>
  );
}
