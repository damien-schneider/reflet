"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { CaretRightIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { StageTrack } from "@/components/request/stage/stage-track";
import { editReleaseHref } from "@/features/changelog/lib/releases/release-links";
import { useMoveStage } from "@/features/feedback/actions/use-move-stage";
import { useReach } from "@/features/feedback/request/answer/reach/use-reach";
import { MilestoneControl } from "@/features/feedback/request/answer/stage/milestone-control";
import type {
  RequestDetail,
  RequestWorkspace,
  Stage,
} from "@/features/feedback/workspace/types";
import { moveAudience, moveEffect } from "@/features/roadmap/lib/board-copy";

interface StageAnswerProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

function ReleaseLink({ request, workspace }: StageAnswerProps) {
  const { release } = request;
  if (!release) {
    return null;
  }
  const name = release.version ?? release.title;
  return (
    <ButtonLink
      className="min-w-0 shrink"
      render={<Link href={editReleaseHref(workspace.slug, release._id)} />}
      size="sm"
      variant="link"
    >
      <span className="truncate">
        {release.publishedAt === null
          ? `Draft of ${name}`
          : `Shipped in ${name}`}
      </span>
      <CaretRightIcon aria-hidden="true" />
    </ButtonLink>
  );
}

/** Where the request is, when it lands and what comes next. */
export function StageAnswer({ request, workspace }: StageAnswerProps) {
  const [isMoving, setIsMoving] = useState(false);
  const stages = useQuery(api.organizations.statuses.list, {
    organizationId: workspace.id,
  });
  const reach = useReach(request._id);
  const moveStage = useMoveStage();
  if (!stages) {
    return <Skeleton aria-hidden="true" className="h-20 w-full" />;
  }
  /** Old requests know their status and no stage of their own. */
  const currentId =
    request.organizationStatus?._id ??
    stages.find(({ semanticStatus }) => semanticStatus === request.status)?._id;
  const move = async (stage: Stage) => {
    setIsMoving(true);
    await moveStage([request._id], stage);
    setIsMoving(false);
  };
  const audienceFor = (stage: Stage) =>
    stage._id === currentId
      ? "It is here now."
      : [moveEffect(request, stage), moveAudience(reach)]
          .filter(Boolean)
          .map((sentence) => `${sentence}.`)
          .join(" ");
  return (
    <StageTrack
      audienceFor={audienceFor}
      currentId={currentId}
      footnote={<MilestoneControl request={request} workspace={workspace} />}
      isPending={isMoving}
      onMove={move}
      shippedAction={<ReleaseLink request={request} workspace={workspace} />}
      stages={stages}
    />
  );
}
