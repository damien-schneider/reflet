"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { useAtomValue } from "jotai";
import type { Ref } from "react";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { RoadmapLane } from "@/features/roadmap/components/lane/roadmap-lane";
import { AddStage } from "@/features/roadmap/components/stages/add-stage";
import {
  StageForms,
  useStageForms,
} from "@/features/roadmap/components/stages/stage-forms";
import { useBoardKeys } from "@/features/roadmap/hooks/use-board-keys";
import { useReturnToCard } from "@/features/roadmap/hooks/use-card-visits";
import type { Lane } from "@/features/roadmap/lib/board";
import { liftedRequestIdAtom } from "@/store/roadmap";

interface RoadmapBoardProps {
  access: BoardAccess;
  lanes: readonly Lane[];
  viewportRef: Ref<HTMLDivElement>;
}

/** The lanes, side by side. Only this box scrolls sideways, never the page. */
export function RoadmapBoard({
  access,
  lanes,
  viewportRef,
}: RoadmapBoardProps) {
  const isDragging = useAtomValue(liftedRequestIdAtom) !== null;
  const forms = useStageForms(access.stages);
  const handleKeyDown = useBoardKeys(lanes, access.move, access.canMove);
  useReturnToCard();

  return (
    <ScrollArea
      className="max-md:-mx-(--cui-page-layout-padding-inline) md:min-h-120 md:grow md:basis-0"
      contentClassName="flex min-h-full items-stretch gap-5 max-md:px-(--cui-page-layout-padding-inline) md:h-full"
      lockAxis="y"
      viewportClassName={cn(
        "max-md:scroll-px-(--cui-page-layout-padding-inline)",
        !isDragging && "max-md:snap-x max-md:snap-mandatory"
      )}
      viewportProps={{
        "aria-label": "Roadmap columns",
        onKeyDown: handleKeyDown,
        role: "region",
      }}
      viewportRef={viewportRef}
    >
      {lanes.map((lane) => (
        <RoadmapLane
          access={access}
          forms={forms}
          key={lane.stage._id}
          lane={lane}
        />
      ))}
      {access.canManageStages ? (
        <>
          <AddStage
            organizationId={access.organizationId}
            stages={access.stages}
          />
          <StageForms access={access} forms={forms} lanes={lanes} />
        </>
      ) : null}
    </ScrollArea>
  );
}
