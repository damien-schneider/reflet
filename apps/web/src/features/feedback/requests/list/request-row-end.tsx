"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { UserPlusIcon } from "@phosphor-icons/react";
import { RelativeAge } from "@/components/list/relative-age";
import { PersonAvatar } from "@/components/person/person-avatar";
import { ReplyCount } from "@/components/request/reply-count";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import { StageMenu } from "@/components/request/stage/stage-menu";
import { OwnerMenu } from "@/features/feedback/properties/owner-menu";
import type { RequestListActions } from "@/features/feedback/requests/list/actions/use-request-list-actions";
import { toPerson } from "@/features/feedback/workspace/request-person";
import type { RequestRow } from "@/features/feedback/workspace/types";
import { personName } from "@/lib/person";

export interface RowPartProps {
  actions: RequestListActions;
  request: RequestRow;
}

function RowStage({ actions, request }: RowPartProps) {
  const { organizationStatus: stage, status, title } = request;
  return (
    <StageMenu
      {...actions.menuAt(request._id, "stage")}
      align="end"
      currentId={stage?._id}
      onSelect={(next) => actions.move([request], next)}
      stages={actions.stages}
    >
      <Button
        aria-label={`Stage of ${title}: ${stage?.name ?? "none"}`}
        className="relative z-1 -ml-2 max-w-full justify-start [--cui-button-padding-inline:0.5rem]"
        size="xs"
        variant="ghost"
      >
        <StageGlyph label={stage?.name} status={status} />
      </Button>
    </StageMenu>
  );
}

function OwnerMark({ request }: Pick<RowPartProps, "request">) {
  const { assignee } = request;
  return assignee ? (
    <PersonAvatar person={toPerson(assignee)} size={18} />
  ) : (
    <UserPlusIcon aria-hidden="true" />
  );
}

function RowOwner({ actions, request }: RowPartProps) {
  const { assignee, title } = request;
  const owner = assignee ? personName(toPerson(assignee)) : null;
  const hint = owner ? `${owner} owns it` : "Nobody owns it";
  if (!actions.workspace.isAdmin) {
    return owner ? (
      <Tooltip>
        <TooltipTrigger render={<span className="inline-flex shrink-0" />}>
          <OwnerMark request={request} />
          <span className="sr-only">{hint}</span>
        </TooltipTrigger>
        <TooltipContent>{hint}</TooltipContent>
      </Tooltip>
    ) : null;
  }
  return (
    <OwnerMenu
      {...actions.menuAt(request._id, "owner")}
      align="end"
      currentId={request.assigneeId ?? null}
      onSelect={(next) => actions.assign([request], next)}
      workspaceId={actions.workspace.id}
    >
      <Button
        aria-label={`Owner of ${title}: ${owner ?? "nobody"}`}
        iconOnly
        size="xs"
        title={hint}
        variant="quiet"
      >
        <OwnerMark request={request} />
      </Button>
    </OwnerMenu>
  );
}

/** Where the request stands, who has it, how much was said and how old it is. */
export function RequestRowEnd({ actions, request }: RowPartProps) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-x-4 sm:w-37 sm:shrink-0 sm:flex-col sm:items-stretch">
      <div className="flex min-w-0 flex-1 sm:flex-none">
        <RowStage actions={actions} request={request} />
      </div>
      <div className="flex h-6 items-center gap-2 sm:ps-11">
        <ReplyCount counts={request} size="label" />
        <span
          className={cn(
            "relative z-1 flex size-6 items-center justify-center sm:ml-auto",
            !request.assignee &&
              "opacity-0 transition-opacity duration-(--duration-fast) group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:hidden"
          )}
        >
          <RowOwner actions={actions} request={request} />
        </span>
        <RelativeAge at={request.createdAt} className="min-w-7 text-right" />
      </div>
    </div>
  );
}
