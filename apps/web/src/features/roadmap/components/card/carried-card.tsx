"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useAtomValue } from "jotai";
import { m, useReducedMotion } from "motion/react";
import { RoadmapCard } from "@/features/roadmap/components/card/roadmap-card";
import type { BoardRequest, BoardStage } from "@/features/roadmap/lib/board";
import { moveAudience, moveEffect } from "@/features/roadmap/lib/board-copy";
import { dropTargetAtom } from "@/store/roadmap";

interface CarriedCardProps {
  request: BoardRequest;
  stages: readonly BoardStage[];
}

/** What letting go would do. Travels with the card, so it is never covered. */
function DropEffect({ request, stages }: CarriedCardProps) {
  const target = useAtomValue(dropTargetAtom);
  const reach = useQuery(api.notifications.reach.forRequest, {
    feedbackId: request._id,
  });
  const stage = stages.find(({ _id }) => _id === target?.stageId);
  if (!stage || stage._id === request.organizationStatusId) {
    return null;
  }
  const consequences = [moveEffect(request, stage), moveAudience(reach)].filter(
    Boolean
  );
  return (
    <div
      className="bg-graphite shadow-lifted animate-in fade-in absolute start-3 top-full mt-2 flex w-max max-w-72 flex-col rounded-md px-3 py-2 duration-150 motion-reduce:animate-none"
      data-drop-effect=""
    >
      <span className="text-cream">
        <Text as="span" size="label" weight="medium">
          {stage.name}
        </Text>
      </span>
      {consequences.map((consequence) => (
        <span className="text-cream opacity-80" key={consequence}>
          <Text as="span" size="caption">
            {consequence}
          </Text>
        </span>
      ))}
    </div>
  );
}

/** What hangs under the pointer while a card is dragged. */
export function CarriedCard({ request, stages }: CarriedCardProps) {
  const isStill = useReducedMotion();
  return (
    <div className="relative cursor-grabbing">
      <m.div
        animate={isStill ? undefined : { rotate: 2 }}
        initial={isStill ? false : { rotate: 0 }}
        transition={{ bounce: 0, duration: 0.2, type: "spring" }}
      >
        <RoadmapCard className="shadow-lifted" request={request}>
          {request.title}
        </RoadmapCard>
      </m.div>
      <DropEffect request={request} stages={stages} />
    </div>
  );
}
