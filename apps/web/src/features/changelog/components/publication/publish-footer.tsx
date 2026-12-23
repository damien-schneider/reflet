"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CalendarCheck, PaperPlaneTilt } from "@phosphor-icons/react";
import type { Ref } from "react";
import { useState } from "react";
import { PickTimeDialog } from "@/features/changelog/components/publication/facts/pick-time-dialog";
import { PaneFooter } from "@/features/changelog/components/publication/pane-footer";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import { reachSentence } from "@/features/changelog/lib/editor/announcement";
import { isMissed } from "@/features/changelog/lib/releases/release-copy";
import { nearMomentLabel } from "@/lib/moment-label";

type Editing = Pick<
  ReleaseEditing,
  "choice" | "publication" | "reach" | "text"
>;

interface PublishFooterProps {
  editing: Editing;
  /** The second button: the first one publishes. */
  quietRef: Ref<HTMLButtonElement>;
}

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
function ScheduledFooter({
  at,
  editing,
  quietRef,
}: PublishFooterProps & { at: number }) {
  const { choice, publication } = editing;
  const isWaiting = publication.isBusy || !choice.isReady;
  const isLate = isMissed({ scheduledPublishAt: at });
  return (
    <>
      <Button
        className="w-full"
        disabled={isWaiting}
        focusableWhenDisabled
        onClick={() => publication.publish(choice.announcement)}
        size="lg"
        variant={isLate ? "solid" : "surface"}
      >
        {isLate ? "Publish now" : "Publish now instead"}
      </Button>
      <Button
        className="self-center"
        disabled={isWaiting}
        focusableWhenDisabled
        onClick={() => publication.cancelSchedule(at, choice.announcement)}
        ref={quietRef}
        variant="quiet"
      >
        Cancel the schedule
      </Button>
    </>
  );
}

function DraftFooter({ editing, quietRef }: PublishFooterProps) {
  const { choice, publication } = editing;
  const isWaiting = publication.isBusy || !choice.isReady;
  const [isPicking, setIsPicking] = useState(false);
  return (
    <>
      <Button
        className="w-full"
        disabled={isWaiting}
        focusableWhenDisabled
        onClick={() => publication.publish(choice.announcement)}
        size="lg"
        variant="solid"
      >
        <PaperPlaneTilt aria-hidden="true" />
        Publish now
      </Button>
      <Button
        className="self-center"
        disabled={isWaiting}
        focusableWhenDisabled
        onClick={() => publication.whenTitled(() => setIsPicking(true))}
        ref={quietRef}
        variant="quiet"
      >
        Pick a day instead
      </Button>
      <PickTimeDialog
        editing={editing}
        onOpenChange={setIsPicking}
        open={isPicking}
      />
    </>
  );
}

/** One clear way forward, one quiet way around it. */
export function PublishFooter({ editing, quietRef }: PublishFooterProps) {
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
      {scheduledAt === undefined ? (
        <DraftFooter editing={editing} quietRef={quietRef} />
      ) : (
        <ScheduledFooter
          at={scheduledAt}
          editing={editing}
          quietRef={quietRef}
        />
      )}
    </PaneFooter>
  );
}
