"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Plus } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { Page } from "@/components/page/page-frame";
import { BoardSkeleton } from "@/features/roadmap/components/board/board-skeleton";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { AddRequestDialog } from "@/features/roadmap/components/page/add-request-dialog";
import { NoStages } from "@/features/roadmap/components/page/no-stages";
import { PublicLine } from "@/features/roadmap/components/page/public-line";
import { RoadmapWorkspace } from "@/features/roadmap/components/page/roadmap-workspace";
import { useMoveRequest } from "@/features/roadmap/hooks/use-move-request";
import { useRoadmap } from "@/features/roadmap/hooks/use-roadmap";
import { useRoadmapFilters } from "@/features/roadmap/hooks/use-roadmap-filters";
import type { RoadmapSummary } from "@/features/roadmap/lib/board-copy";
import { roadmapSentence } from "@/features/roadmap/lib/board-copy";

/** `null` keeps the line open while it loads. */
function summaryLine(
  summary: RoadmapSummary | null | undefined
): string | null | undefined {
  if (summary === undefined) {
    return null;
  }
  return summary ? roadmapSentence(summary) : undefined;
}

interface RoadmapPageProps {
  isAdmin: boolean;
  isMember: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

export function RoadmapPage({
  isAdmin,
  isMember,
  organizationId,
  orgSlug,
}: RoadmapPageProps) {
  const [isAdding, setIsAdding] = useState(false);
  const controls = useRoadmapFilters();
  const move = useMoveRequest();
  const { board, summary } = useRoadmap(organizationId, controls.filters);
  const base = `/dashboard/${orgSlug}`;
  const hasStages = board !== null && board.stages.length > 0;
  const access: BoardAccess = {
    canManageStages: isAdmin,
    canMove: isMember,
    move,
    organizationId,
    requestHref: (requestId) => `${base}/feedback/${requestId}`,
    stages: board?.stages ?? [],
  };

  return (
    <Page
      actions={
        isMember ? (
          <Button
            disabled={!hasStages}
            onClick={() => setIsAdding(true)}
            variant="solid"
          >
            <Plus aria-hidden="true" />
            Add to roadmap
          </Button>
        ) : null
      }
      meta={
        summary ? (
          <PublicLine
            isAdmin={isAdmin}
            organizationId={organizationId}
            summary={summary}
          />
        ) : null
      }
      summary={summaryLine(summary)}
      title="Roadmap"
      width="wide"
    >
      {board === null ? <BoardSkeleton /> : null}
      {board && !hasStages ? (
        <NoStages isAdmin={isAdmin} organizationId={organizationId} />
      ) : null}
      {board && hasStages ? (
        <RoadmapWorkspace
          access={access}
          base={base}
          controls={controls}
          data={board}
        />
      ) : null}
      <AddRequestDialog
        access={access}
        isOpen={isAdding}
        onOpenChange={setIsAdding}
      />
    </Page>
  );
}
