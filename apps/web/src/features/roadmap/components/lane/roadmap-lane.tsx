"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { useDroppable } from "@dnd-kit/core";
import { useRef, useState } from "react";
import { VIEWPORT_STOP } from "@/components/page/pane/viewport-stop";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { LaneCards } from "@/features/roadmap/components/lane/lane-cards";
import { LaneComposer } from "@/features/roadmap/components/lane/lane-composer";
import { LaneHead } from "@/features/roadmap/components/lane/lane-head";
import type { StageFormsState } from "@/features/roadmap/components/stages/stage-forms";
import { laneListId } from "@/features/roadmap/hooks/use-roadmap-drag";
import type { Lane } from "@/features/roadmap/lib/board";

/* The cards sit in a box that is wider than the lane, for their shadow. The last
   lane keeps that room to itself, or the board would scroll by it. */
const ROOM_FOR_SHADOW = "last:pe-1.5";

/** Four lanes share a laptop screen. With more, each keeps its full width. */
const LANES_THAT_SHRINK = 4;

interface RoadmapLaneProps {
  access: BoardAccess;
  forms: StageFormsState;
  lane: Lane;
}

export function RoadmapLane({ access, forms, lane }: RoadmapLaneProps) {
  const [isAdding, setIsAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const { setNodeRef } = useDroppable({ id: lane.stage._id });
  const canShrink = access.stages.length <= LANES_THAT_SHRINK;

  return (
    <section
      aria-labelledby={`${laneListId(lane.stage._id)}-name`}
      className={cn(
        "group/lane border-line flex max-w-100 flex-1 snap-start flex-col gap-4 ps-5 not-first:border-s first:ps-0 max-md:w-[calc(100vw-5rem)] max-md:flex-none",
        ROOM_FOR_SHADOW,
        canShrink ? "md:min-w-62.5" : "md:min-w-70"
      )}
      data-stage-id={lane.stage._id}
      ref={setNodeRef}
    >
      <LaneHead
        access={access}
        addRef={addButton}
        forms={forms}
        isAdding={isAdding}
        lane={lane}
        onAdd={() => setIsAdding(!isAdding)}
      />
      <ScrollArea
        className="-mx-1.5 min-h-0 md:flex-1"
        contentClassName="px-1.5 pt-0.5"
        lockAxis="x"
        viewportProps={VIEWPORT_STOP}
      >
        {isAdding ? (
          <LaneComposer
            access={access}
            onClose={() => {
              setIsAdding(false);
              addButton.current?.focus();
            }}
            stage={lane.stage}
          />
        ) : null}
        <LaneCards access={access} isAdding={isAdding} lane={lane} />
      </ScrollArea>
    </section>
  );
}
