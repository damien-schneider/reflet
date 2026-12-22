"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useState } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { StageTrack } from "@/components/request/stage/stage-track";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { DemoWindow } from "@/features/marketing/product/demo-window";
import { PublicRoadmap } from "@/features/marketing/product/demos/plan/public-roadmap";
import {
  MOVING_CARD,
  STAGES,
} from "@/features/marketing/product/demos/plan/roadmap-example";
import type { StageStatus } from "@/lib/stage";
import { stageLabel } from "@/lib/stage";

const FIRST_STATUS: StageStatus = "under_review";
const AUTHOR = { name: "Sofia Klein" };

/** Move a request, and see the public roadmap follow. */
export function PlanDemo() {
  const [status, setStatus] = useState<StageStatus>(FIRST_STATUS);
  const isMoved = status !== FIRST_STATUS;
  return (
    <DemoWindow
      className="flex flex-col justify-center gap-9"
      label="Example: a request on your side, and the public roadmap"
    >
      <div className="bg-card shadow-raised grid gap-x-10 gap-y-5 rounded-2xl p-4 sm:grid-cols-2 sm:p-5">
        <div className="flex flex-col gap-2.5">
          <Text size="caption" tone="muted">
            Your side
          </Text>
          <Heading level={3} size="heading-4" weight="semibold">
            {MOVING_CARD.title}
          </Heading>
          <span className="flex items-center gap-2">
            <PersonAvatar person={AUTHOR} size={20} />
            <Text className="flex-1" size="label" tone="muted">
              {AUTHOR.name}
            </Text>
            <LiftMark count={MOVING_CARD.votes} />
          </span>
        </div>
        <StageTrack
          currentId={status}
          footnote={
            isMoved ? "Sofia gets a notification." : "Sofia asked for it."
          }
          hasShortcut={false}
          onMove={(stage) => setStatus(stage.semanticStatus)}
          shippedAction={
            <Button
              onClick={() => setStatus(FIRST_STATUS)}
              size="sm"
              variant="link"
            >
              <ArrowCounterClockwise aria-hidden />
              Start over
            </Button>
          }
          stages={STAGES}
        />
      </div>
      <PublicRoadmap status={status} />
      <p className="sr-only" role="status">
        {isMoved
          ? `Moved to ${stageLabel(status)}. The public roadmap shows it.`
          : ""}
      </p>
    </DemoWindow>
  );
}
