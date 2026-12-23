"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/state/empty-state";
import { MatchCount } from "@/components/state/match-count";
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
  const matching = controls.isFiltered
    ? lanes.reduce((sum, lane) => sum + lane.requests.length, 0)
    : null;
  const hasNoMatch = matching === 0;
  const { scrollToStage, viewportRef, visibleIds } = useVisibleStages(
    lanes.map(({ stage }) => stage._id),
    !hasNoMatch
  );
  const isWiderThanScreen = visibleIds.length < lanes.length;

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
        <MatchCount count={matching} noun="request" />
        {hasNoMatch ? (
          <EmptyState
            action={
              <Button onClick={controls.clearFilters} variant="surface">
                Show everything
              </Button>
            }
            description="Change the search or the menus above, or start over."
            icon={<MagnifyingGlassIcon aria-hidden="true" />}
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
