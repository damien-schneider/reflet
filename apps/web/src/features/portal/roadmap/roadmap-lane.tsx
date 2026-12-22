"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { useId, useState } from "react";
import { ArrowLink } from "@/components/list/arrow-link";
import { StageIcon } from "@/components/request/stage/stage-icon";
import type { PortalLinks } from "@/features/portal/lib/portal-links";
import { RoadmapCard } from "@/features/portal/roadmap/roadmap-card";
import type {
  PhaseLane,
  RoadmapPhase,
} from "@/features/portal/roadmap/roadmap-phases";

const FIRST_CARDS = 6;

const NOTHING: Record<RoadmapPhase, string> = {
  completed: "The first shipped idea will show up here.",
  in_progress: "Nothing is being built from this list right now.",
  planned: "Nothing is planned right now.",
};

function LaneHead({ id, lane }: { id: string; lane: PhaseLane }) {
  const { label, phase, stages, total } = lane;
  return (
    <div className="flex flex-col gap-2 max-md:sr-only">
      <div className="flex h-7.5 items-center gap-2">
        <StageIcon showLabel={false} status={phase} />
        <Heading id={id} level={2} size="label" weight="medium">
          {label}
        </Heading>
        <Text as="span" numeric size="label" tone="muted">
          {total}
        </Text>
      </div>
      {stages.length > 1 ? (
        <Text as="p" size="label" tone="muted">
          <span className="sr-only">Stages: </span>
          {stages.map(({ name }) => name).join(" · ")}
        </Text>
      ) : null}
    </div>
  );
}

interface RoadmapLaneProps {
  isOpenOnPhone: boolean;
  lane: PhaseLane;
  links: PortalLinks;
}

/** One phase of the plan. */
export function RoadmapLane({ isOpenOnPhone, lane, links }: RoadmapLaneProps) {
  const id = useId();
  const [isWhole, setIsWhole] = useState(false);
  const { ideas, phase, stages, total } = lane;
  const shown = isWhole ? ideas : ideas.slice(0, FIRST_CARDS);
  const left = ideas.length - shown.length;
  const stageIds = stages.map((stage) => stage.id).join(",");
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "md:border-line flex min-w-0 flex-col gap-3 md:border-s md:px-5 md:first:border-s-0 md:first:ps-0 md:last:pe-0",
        !isOpenOnPhone && "max-md:hidden"
      )}
    >
      <LaneHead id={id} lane={lane} />
      {ideas.length === 0 ? (
        <Text as="p" className="text-pretty" size="label" tone="muted">
          {NOTHING[phase]}
        </Text>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {shown.map(({ idea, stageName }) => (
            <RoadmapCard
              href={links.idea(idea._id)}
              idea={idea}
              key={idea._id}
              stageName={stageName}
            />
          ))}
        </ul>
      )}
      {left > 0 ? (
        <Button
          className="self-start"
          onClick={() => setIsWhole(true)}
          variant="quiet"
        >
          Show {left} more
        </Button>
      ) : null}
      {left === 0 && total > ideas.length ? (
        <ArrowLink
          className="self-start"
          href={`${links.home}?status=${stageIds}`}
        >
          See all {total}
        </ArrowLink>
      ) : null}
    </section>
  );
}
