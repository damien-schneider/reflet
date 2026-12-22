"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import type { DraggableAttributes } from "@dnd-kit/core";
import { DotsSixVertical } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { StageMenu } from "@/components/request/stage/stage-menu";
import type { BoardRequest, BoardStage } from "@/features/roadmap/lib/board";
import { moveAudience, moveEffect } from "@/features/roadmap/lib/board-copy";

interface MoveMenuProps {
  /** From dnd-kit: Space on the button picks the card up. */
  drag: {
    attributes: DraggableAttributes;
    setActivatorNodeRef: (element: HTMLElement | null) => void;
  };
  onMove: (stage: BoardStage) => void;
  request: BoardRequest;
  stages: readonly BoardStage[];
}

/** Click or Enter lists the stages. Space picks the card up. */
export function MoveMenu({ drag, onMove, request, stages }: MoveMenuProps) {
  const [wasOpened, setWasOpened] = useState(false);
  const reach = useQuery(
    api.notifications.reach.forRequest,
    wasOpened ? { feedbackId: request._id } : "skip"
  );

  const audienceFor = (stage: BoardStage) =>
    stage._id === request.organizationStatusId
      ? `“${request.title}” is here now.`
      : [moveEffect(request, stage), moveAudience(reach)]
          .filter(Boolean)
          .map((sentence) => `${sentence}.`)
          .join(" ");

  return (
    <span className="group-focus-within/card:opacity-100 group-hover/card:opacity-100 has-[[aria-expanded=true]]:opacity-100 pointer-fine:opacity-0">
      <StageMenu
        align="end"
        audienceFor={audienceFor}
        currentId={request.organizationStatusId}
        onOpenChange={(isOpen) => isOpen && setWasOpened(true)}
        onSelect={onMove}
        stages={stages}
      >
        <Button
          {...drag.attributes}
          aria-label={`Move ${request.title}`}
          className="cursor-grab [--cui-button-background:var(--card)]"
          data-move=""
          iconOnly
          ref={drag.setActivatorNodeRef}
          size="xs"
          title="Move (M)"
          variant="ghost"
        >
          <DotsSixVertical aria-hidden="true" weight="bold" />
        </Button>
      </StageMenu>
    </span>
  );
}
