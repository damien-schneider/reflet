"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useAtomValue } from "jotai";
import { Fragment, useState } from "react";
import { DraggableCard } from "@/features/roadmap/components/card/draggable-card";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { DropSlot } from "@/features/roadmap/components/lane/drop-slot";
import { laneListId } from "@/features/roadmap/hooks/use-roadmap-drag";
import type { Lane } from "@/features/roadmap/lib/board";
import { dropTargetAtom, liftedRequestIdAtom } from "@/store/roadmap";

const CARDS_PER_STEP = 20;

function LaneNote({ lane }: { lane: Lane }) {
  const { hiddenCount, stage } = lane;
  return (
    <li className="list-none py-1">
      <Text as="p" tone="muted">
        {hiddenCount > 0
          ? `${hiddenCount} hidden by your filters.`
          : `Nothing in ${stage.name} yet.`}
      </Text>
    </li>
  );
}

function useDropIndex(lane: Lane) {
  const target = useAtomValue(dropTargetAtom);
  if (target?.stageId !== lane.stage._id) {
    return null;
  }
  return target.index ?? Number.POSITIVE_INFINITY;
}

interface LaneCardsProps {
  access: BoardAccess;
  /** The composer stands above the cards. */
  isAdding: boolean;
  lane: Lane;
}

export function LaneCards({ access, isAdding, lane }: LaneCardsProps) {
  const [limit, setLimit] = useState(CARDS_PER_STEP);
  const liftedId = useAtomValue(liftedRequestIdAtom);
  const dropIndex = useDropIndex(lane);
  const shown = lane.requests.slice(0, limit);
  const rest = lane.requests.length - shown.length;
  const slot = liftedId && dropIndex !== null ? <DropSlot /> : null;
  const others = shown.filter(({ _id }) => _id !== liftedId);
  const cardBelowSlot = others[dropIndex ?? 0]?._id;
  const arrangement = [
    isAdding,
    slot && dropIndex,
    ...shown.map(({ _id }) => _id),
  ].join();

  return (
    <ul
      aria-labelledby={`${laneListId(lane.stage._id)}-name`}
      className="relative flex flex-col gap-2.5 pb-10 max-md:pb-2"
      data-dragging={liftedId ? "true" : "false"}
      id={laneListId(lane.stage._id)}
    >
      {shown.map((request) => (
        <Fragment key={request._id}>
          {request._id === cardBelowSlot ? slot : null}
          <DraggableCard
            arrangement={arrangement}
            canMove={access.canMove}
            href={access.requestHref(request._id)}
            onMove={(moved, stage) => access.move(moved, { stage })}
            request={request}
            stages={access.stages}
          />
        </Fragment>
      ))}
      {cardBelowSlot ? null : slot}
      {shown.length === 0 && !slot ? <LaneNote lane={lane} /> : null}
      {rest > 0 ? (
        <li className="list-none">
          <Button
            onClick={() => setLimit(limit + CARDS_PER_STEP)}
            variant="ghost"
          >
            Show {Math.min(rest, CARDS_PER_STEP)} more
          </Button>
        </li>
      ) : null}
    </ul>
  );
}
