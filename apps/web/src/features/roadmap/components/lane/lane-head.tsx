"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { Plus } from "@phosphor-icons/react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { LaneMenu } from "@/features/roadmap/components/lane/lane-menu";
import type { StageFormsState } from "@/features/roadmap/components/stages/stage-forms";
import { laneListId } from "@/features/roadmap/hooks/use-roadmap-drag";
import type { Lane } from "@/features/roadmap/lib/board";
import { wordFor } from "@/lib/count-words";
import { stageLabel } from "@/lib/stage";

interface LaneHeadProps {
  access: BoardAccess;
  /** Gets the focus back once the composer is closed. */
  addRef: React.Ref<HTMLButtonElement>;
  forms: StageFormsState;
  isAdding: boolean;
  lane: Lane;
  onAdd: () => void;
}

export function LaneHead({
  access,
  addRef,
  forms,
  isAdding,
  lane,
  onAdd,
}: LaneHeadProps) {
  const { requests, stage } = lane;
  const label = `Add a request to ${stage.name}`;
  return (
    <div className="flex h-7.5 shrink-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="flex"
        title={stageLabel(stage.semanticStatus)}
      >
        <StageIcon label={null} status={stage.semanticStatus} />
      </span>
      <Heading
        className="truncate"
        id={`${laneListId(stage._id)}-name`}
        level={2}
        size="body"
        title={stage.name}
        weight="medium"
      >
        {stage.name}
      </Heading>
      <Text
        as="span"
        className="animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
        key={requests.length}
        numeric
        tone="muted"
        weight="medium"
      >
        {requests.length}
        <span className="sr-only">
          {wordFor(requests.length, "request", "requests")}
        </span>
      </Text>
      <span className="flex-1" />
      {access.canManageStages ? (
        <span className="group-focus-within/lane-head:opacity-100 group-hover/lane:opacity-100 focus-within:opacity-100 has-[[aria-expanded=true]]:opacity-100 pointer-fine:opacity-0">
          <LaneMenu
            forms={forms}
            organizationId={access.organizationId}
            requestCount={requests.length + lane.hiddenCount}
            stage={stage}
            stages={access.stages}
          />
        </span>
      ) : null}
      {access.canMove ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-expanded={isAdding}
                aria-label={label}
                iconOnly
                onClick={onAdd}
                ref={addRef}
                variant="ghost"
              />
            }
          >
            <Plus aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      ) : null}
    </div>
  );
}
