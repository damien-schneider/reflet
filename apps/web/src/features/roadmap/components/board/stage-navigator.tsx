"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useDroppable } from "@dnd-kit/core";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import type { Lane } from "@/features/roadmap/lib/board";
import { rangeText } from "@/features/roadmap/lib/board-copy";
import { mapZoneId } from "@/features/roadmap/lib/drag/drop-zones";
import { phaseOf } from "@/lib/stage";

interface MapStepProps {
  isVisible: boolean;
  lane: Lane;
  onSelect: () => void;
  /** Stages of one phase stand together. */
  startsPhase: boolean;
}

/** One stage of the map. Click to go there, or drop a card on it. */
function MapStep({ isVisible, lane, onSelect, startsPhase }: MapStepProps) {
  const { stage } = lane;
  const { isOver, setNodeRef } = useDroppable({ id: mapZoneId(stage._id) });
  return (
    <li className={cn("min-w-1.5 flex-1", startsPhase && "ms-1.5")}>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              aria-current={isVisible ? "true" : undefined}
              aria-label={`Go to ${stage.name}`}
              className="group/step flex h-7.5 w-full items-center pointer-coarse:-my-1.75 pointer-coarse:h-11"
              onClick={onSelect}
              ref={setNodeRef}
              type="button"
            />
          }
        >
          <span
            className={cn(
              "h-1.5 w-full rounded-full transition-[height,background-color] duration-(--duration-fast) group-hover/step:h-2",
              isVisible ? "bg-primary" : "bg-free",
              isOver && "bg-olive h-3"
            )}
          />
        </TooltipTrigger>
        <TooltipContent>
          {stage.name}, {lane.requests.length}
        </TooltipContent>
      </Tooltip>
    </li>
  );
}

interface StageNavigatorProps {
  lanes: readonly Lane[];
  onSelect: (stageId: string | undefined) => void;
  visibleIds: readonly string[];
}

/** Where you are on a board that is wider than the screen. */
export function StageNavigator({
  lanes,
  onSelect,
  visibleIds,
}: StageNavigatorProps) {
  const visible = new Set(visibleIds);
  const ids = lanes.map(({ stage }) => stage._id);
  const first = lanes.findIndex(({ stage }) => stage._id === visibleIds[0]);
  const last = lanes.findIndex(({ stage }) => stage._id === visibleIds.at(-1));

  return (
    <nav aria-label="Stages" className="flex min-w-0 items-center gap-1">
      <ol className="me-2 flex w-42 items-center gap-0.75 max-sm:flex-1">
        {lanes.map((lane, index) => {
          const previous = lanes[index - 1]?.stage.semanticStatus;
          return (
            <MapStep
              isVisible={visible.has(lane.stage._id)}
              key={lane.stage._id}
              lane={lane}
              onSelect={() => onSelect(lane.stage._id)}
              startsPhase={
                previous !== undefined &&
                phaseOf(previous) !== phaseOf(lane.stage.semanticStatus)
              }
            />
          );
        })}
      </ol>
      <Text as="span" className="whitespace-nowrap" size="label" tone="muted">
        {rangeText({ count: lanes.length, first, last })}
      </Text>
      <Button
        aria-label="Previous stage"
        disabled={first <= 0}
        focusableWhenDisabled
        iconOnly
        onClick={() => onSelect(ids[first - 1])}
        variant="ghost"
      >
        <CaretLeft aria-hidden="true" />
      </Button>
      <Button
        aria-label="Next stage"
        disabled={last === lanes.length - 1}
        focusableWhenDisabled
        iconOnly
        onClick={() => onSelect(ids[first + 1])}
        variant="ghost"
      >
        <CaretRight aria-hidden="true" />
      </Button>
    </nav>
  );
}
