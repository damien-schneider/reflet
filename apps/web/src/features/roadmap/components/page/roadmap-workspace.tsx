"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { EmptyState } from "@/components/state/empty-state";
import { BoardDnd } from "@/features/roadmap/components/board/board-dnd";
import { RoadmapBoard } from "@/features/roadmap/components/board/roadmap-board";
import { StageNavigator } from "@/features/roadmap/components/board/stage-navigator";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { RoadmapControls } from "@/features/roadmap/components/page/roadmap-controls";
import type { RoadmapData } from "@/features/roadmap/hooks/use-roadmap";
import type { useRoadmapFilters } from "@/features/roadmap/hooks/use-roadmap-filters";
import { useVisibleStages } from "@/features/roadmap/hooks/use-visible-stages";

interface RoadmapWorkspaceProps {
  access: BoardAccess;
  base: string;
  controls: ReturnType<typeof useRoadmapFilters>;
  data: RoadmapData;
}

/** The controls and the board. A card can be dropped on either of them. */
export function RoadmapWorkspace({
  access,
  base,
  controls,
  data,
}: RoadmapWorkspaceProps) {
  const { lanes, milestones, requests } = data;
  const { scrollToStage, viewportRef, visibleIds } = useVisibleStages(
    lanes.map(({ stage }) => stage._id)
  );
  const isWiderThanScreen = visibleIds.length < lanes.length;
  const hasNoMatch =
    controls.isFiltered && lanes.every((lane) => lane.requests.length === 0);

  return (
    <BoardDnd allRequests={requests} lanes={lanes} move={access.move}>
      <div className="flex flex-1 flex-col gap-5 md:-mb-14">
        <RoadmapControls
          base={base}
          controls={controls}
          milestones={milestones}
          navigator={
            isWiderThanScreen && !hasNoMatch ? (
              <StageNavigator
                lanes={lanes}
                onSelect={scrollToStage}
                visibleIds={visibleIds}
              />
            ) : null
          }
          requests={requests}
        />
        {hasNoMatch ? (
          <EmptyState
            action={
              <Button onClick={controls.clearFilters} variant="surface">
                Show everything
              </Button>
            }
            className="flex-1"
            description="Change the search or the menus above, or start over."
            title={
              controls.filters.search
                ? `No request matches “${controls.filters.search}”`
                : "No request matches these filters"
            }
          />
        ) : (
          <RoadmapBoard
            access={access}
            lanes={lanes}
            viewportRef={viewportRef}
          />
        )}
      </div>
    </BoardDnd>
  );
}
