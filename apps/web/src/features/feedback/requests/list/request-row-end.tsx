"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ChatCircleIcon, UserPlusIcon } from "@phosphor-icons/react";
import { RelativeAge } from "@/components/list/relative-age";
import { PersonAvatar } from "@/components/person/person-avatar";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import { StageMenu } from "@/components/request/stage/stage-menu";
import { OwnerMenu } from "@/features/feedback/properties/owner-menu";
import type { RequestListActions } from "@/features/feedback/requests/list/use-request-list-actions";
import { toPerson } from "@/features/feedback/workspace/request-person";
import type { RequestRow } from "@/features/feedback/workspace/types";
import { countOf } from "@/lib/count-words";
import { personName } from "@/lib/person";

export interface RowPartProps {
  actions: RequestListActions;
  request: RequestRow;
}

function RowStage({ actions, request }: RowPartProps) {
  const { organizationStatus: stage, status, title } = request;
  return (
    <StageMenu
      align="end"
      currentId={stage?._id}
      onOpenChange={(isOpen) =>
        actions.setMenu(isOpen ? { id: request._id, kind: "stage" } : null)
      }
      onSelect={(next) => actions.move([request], next)}
      open={actions.isMenuOpen(request._id, "stage")}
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
      align="end"
      currentId={request.assigneeId ?? null}
      onOpenChange={(isOpen) =>
        actions.setMenu(isOpen ? { id: request._id, kind: "owner" } : null)
      }
      onSelect={(next) => actions.assign([request], next)}
      open={actions.isMenuOpen(request._id, "owner")}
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

const repliesText = (count: number) => countOf(count, "reply", "replies");

/** Where the request stands, who has it, how much was said and how old it is. */
export function RequestRowEnd({ actions, request }: RowPartProps) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-x-4 sm:w-37 sm:shrink-0 sm:flex-col sm:items-stretch">
      <div className="flex min-w-0 flex-1 sm:flex-none">
        <RowStage actions={actions} request={request} />
      </div>
      <div className="flex h-6 items-center gap-2 sm:ps-11">
        <Text
          as="span"
          className="flex items-center gap-1.5"
          size="label"
          tone="muted"
        >
          <ChatCircleIcon
            aria-hidden="true"
            className="text-faint size-3.75 shrink-0"
          />
          <span aria-hidden="true">{request.commentCount}</span>
          <span className="sr-only">{repliesText(request.commentCount)}</span>
        </Text>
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
