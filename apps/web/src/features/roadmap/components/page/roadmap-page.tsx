"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Plus } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { Page } from "@/components/page/page-frame";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { NewRequestDialog } from "@/features/feedback/new-request/new-request-dialog";
import { useNewRequestDialog } from "@/features/feedback/new-request/use-new-request-dialog";
import { BoardSkeleton } from "@/features/roadmap/components/board/board-skeleton";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { NoStages } from "@/features/roadmap/components/page/no-stages";
import {
  PublicLine,
  PublicLineSkeleton,
} from "@/features/roadmap/components/page/public-line";
import { RoadmapWorkspace } from "@/features/roadmap/components/page/roadmap-workspace";
import { useMoveRequest } from "@/features/roadmap/hooks/use-move-request";
import { useRoadmap } from "@/features/roadmap/hooks/use-roadmap";
import { useRoadmapFilters } from "@/features/roadmap/hooks/use-roadmap-filters";
import type { BoardStage } from "@/features/roadmap/lib/board";
import type { RoadmapSummary } from "@/features/roadmap/lib/board-copy";
import { roadmapSentence } from "@/features/roadmap/lib/board-copy";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";
import { useSingleKey } from "@/hooks/use-single-key";
import type { ShortcutGroup } from "@/store/page-shortcuts";

/** `null` keeps the line open while it loads. */
function summaryLine(
  summary: RoadmapSummary | null | undefined
): string | null | undefined {
  if (summary === undefined) {
    return null;
  }
  return summary ? roadmapSentence(summary) : undefined;
}

/** What a team decides first, so the stage it most likely wants. */
const likelyStage = (stages: readonly BoardStage[]): BoardStage | undefined =>
  stages.find(({ semanticStatus }) => semanticStatus === "planned") ??
  stages[0];

const BOARD_SHORTCUTS: ShortcutGroup = {
  shortcuts: [{ keys: ["N"], label: "New request" }],
  title: "Roadmap",
};

interface AddToRoadmapProps {
  access: BoardAccess;
  isAdmin: boolean;
  orgSlug: string;
}

/** The way to a new request, which starts in a stage here. */
function AddToRoadmap({ access, isAdmin, orgSlug }: AddToRoadmapProps) {
  const { move, organizationId, stages } = access;
  const hasStages = stages.length > 0;
  const { isOpen, setIsOpen, show } = useNewRequestDialog(hasStages);
  const shortcut = useSingleKey("n");
  usePageShortcuts(BOARD_SHORTCUTS);
  return (
    <>
      <Button
        aria-keyshortcuts={shortcut}
        disabled={!hasStages}
        focusableWhenDisabled
        onClick={show}
        variant="solid"
      >
        <Plus aria-hidden="true" />
        Add to roadmap
      </Button>
      <NewRequestDialog
        board={{
          onMove: (request, { _id }) => {
            const stage = stages.find((candidate) => candidate._id === _id);
            if (stage) {
              move(request, { stage });
            }
          },
          startStage: likelyStage(stages),
        }}
        onOpenChange={setIsOpen}
        open={isOpen}
        workspace={{ id: organizationId, isAdmin, slug: orgSlug }}
      />
    </>
  );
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
  const controls = useRoadmapFilters();
  const move = useMoveRequest();
  const { board, summary } = useRoadmap(organizationId, controls.filters);
  const base = `/dashboard/${orgSlug}`;
  const stages = board?.stages ?? [];
  const hasStages = stages.length > 0;
  const access: BoardAccess = {
    canManageStages: isAdmin,
    canMove: isMember,
    move,
    organizationId,
    requestHref: (requestId) => `${base}/feedback/${requestId}`,
    stages,
  };

  return (
    <Page
      actions={
        isMember ? (
          <AddToRoadmap access={access} isAdmin={isAdmin} orgSlug={orgSlug} />
        ) : null
      }
      meta={
        summary === undefined ? (
          <PublicLineSkeleton />
        ) : (
          summary && (
            <PublicLine
              isAdmin={isAdmin}
              organizationId={organizationId}
              summary={summary}
            />
          )
        )
      }
      summary={summaryLine(summary)}
      title={PAGE_NAMES["/roadmap"]}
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
    </Page>
  );
}
