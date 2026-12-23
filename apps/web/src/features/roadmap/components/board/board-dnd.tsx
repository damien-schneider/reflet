"use client";

import { DndContext, DragOverlay } from "@dnd-kit/core";
import { useAtomValue } from "jotai";
import { domMax, LazyMotion, useReducedMotion } from "motion/react";
import { CarriedCard } from "@/features/roadmap/components/card/carried-card";
import type { MoveRequest } from "@/features/roadmap/hooks/use-move-request";
import { useRoadmapDrag } from "@/features/roadmap/hooks/use-roadmap-drag";
import type { BoardRequest, Lane } from "@/features/roadmap/lib/board";
import {
  createAnnouncements,
  DRAG_INSTRUCTIONS,
} from "@/features/roadmap/lib/drag/board-announcements";
import { detectZone } from "@/features/roadmap/lib/drag/drop-zones";
import { liftedRequestIdAtom } from "@/store/roadmap";

const DROP = { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" } as const;

interface BoardDndProps {
  allRequests: readonly BoardRequest[];
  children: React.ReactNode;
  lanes: readonly Lane[];
  move: MoveRequest;
}

/** Carries cards between lanes, and onto the stage map above the board. */
export function BoardDnd({
  allRequests,
  children,
  lanes,
  move,
}: BoardDndProps) {
  const drag = useRoadmapDrag(lanes, move);
  const liftedId = useAtomValue(liftedRequestIdAtom);
  const lifted = allRequests.find(({ _id }) => _id === liftedId);
  const isStill = useReducedMotion();
  const stages = lanes.map(({ stage }) => stage);

  return (
    <DndContext
      {...drag}
      accessibility={{
        announcements: createAnnouncements(allRequests, stages),
        screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS },
      }}
      collisionDetection={detectZone}
      id="roadmap"
    >
      <LazyMotion features={domMax} strict>
        {children}
        <DragOverlay dropAnimation={isStill ? null : DROP}>
          {lifted ? <CarriedCard request={lifted} stages={stages} /> : null}
        </DragOverlay>
      </LazyMotion>
    </DndContext>
  );
}
