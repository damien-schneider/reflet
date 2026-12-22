"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  CalendarCheck,
  CalendarDots,
  PaperPlaneTilt,
} from "@phosphor-icons/react";
import { useState } from "react";
import { PickTimeDialog } from "@/features/changelog/components/publication/facts/pick-time-dialog";
import { PaneFooter } from "@/features/changelog/components/publication/pane-footer";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import { reachSentence } from "@/features/changelog/lib/editor/announcement";
import { isMissed } from "@/features/changelog/lib/releases/release-copy";
import { nearDayLabel, nearMomentLabel } from "@/lib/moment-label";

type Editing = Pick<
  ReleaseEditing,
  "choice" | "publication" | "reach" | "text"
>;

const MAIN_BUTTON = "h-10.5 w-full";

function ScheduledLine({ at }: { at: number }) {
  const isLate = isMissed({ scheduledPublishAt: at });
  return (
    <div className="flex items-center gap-2" role="status">
      <CalendarCheck
        aria-hidden="true"
        className={isLate ? "text-ochre size-4" : "text-olive size-4"}
      />
      <Text size="label" tone={isLate ? "warning" : undefined} weight="medium">
        {isLate
          ? `This should have gone out on ${nearMomentLabel(at)}.`
          : `Goes online on ${nearMomentLabel(at)}.`}
      </Text>
    </div>
  );
}

/** It has a day. Nothing left to do but wait, change it, or go earlier. */
function ScheduledFooter({ at, editing }: { at: number; editing: Editing }) {
  const { choice, publication } = editing;
  const isLate = isMissed({ scheduledPublishAt: at });
  return (
    <>
      <Button
        className={MAIN_BUTTON}
        disabled={publication.isBusy}
        onClick={() => publication.publish(choice.announcement)}
        size="md"
        variant={isLate ? "solid" : "surface"}
      >
        {isLate ? "Publish now" : "Publish now instead"}
      </Button>
      <Button
        className="self-center"
        disabled={publication.isBusy}
        onClick={() => publication.cancelSchedule(at, choice.announcement)}
        variant="quiet"
      >
        Cancel the schedule
      </Button>
    </>
  );
}

function PlannedFooter({ at, editing }: { at: number; editing: Editing }) {
  const { choice, publication } = editing;
  return (
    <>
      <Button
        className={MAIN_BUTTON}
        disabled={publication.isBusy}
        onClick={() => publication.schedule(at, choice.announcement)}
        size="md"
        variant="solid"
      >
        <CalendarDots aria-hidden="true" />
        Schedule for {nearDayLabel(at)}
      </Button>
      <Button
        className="self-center"
        disabled={publication.isBusy}
        onClick={() => publication.publish(choice.announcement)}
        variant="quiet"
      >
        Publish now instead
      </Button>
    </>
  );
}

function DraftFooter({ editing }: { editing: Editing }) {
  const { choice, publication } = editing;
  const [isPicking, setIsPicking] = useState(false);
  return (
    <>
      <Button
        className={MAIN_BUTTON}
        disabled={publication.isBusy}
        onClick={() => publication.publish(choice.announcement)}
        size="md"
        variant="solid"
      >
        <PaperPlaneTilt aria-hidden="true" />
        Publish now
      </Button>
      <Button
        className="self-center"
        onClick={() => setIsPicking(true)}
        variant="quiet"
      >
        Pick a day instead
      </Button>
      <PickTimeDialog
        onOpenChange={setIsPicking}
        onPick={choice.setPlannedAt}
        open={isPicking}
        value={null}
      />
    </>
  );
}

/** One clear way forward, one quiet way around it. */
export function PublishFooter({ editing }: { editing: Editing }) {
  const { choice, reach, text } = editing;
  const scheduledAt = text.release?.scheduledPublishAt;

  return (
    <PaneFooter>
      {scheduledAt === undefined ? null : <ScheduledLine at={scheduledAt} />}
      {reach ? (
        <Text as="p" size="caption" tone="muted">
          {reachSentence(reach, choice.announcement)}
        </Text>
      ) : null}
      {scheduledAt === undefined ? null : (
        <ScheduledFooter at={scheduledAt} editing={editing} />
      )}
      {scheduledAt === undefined && choice.publishAt !== null ? (
        <PlannedFooter at={choice.publishAt} editing={editing} />
      ) : null}
      {scheduledAt === undefined && choice.publishAt === null ? (
        <DraftFooter editing={editing} />
      ) : null}
    </PaneFooter>
  );
}
