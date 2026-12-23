"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import {
  ArrowCounterClockwiseIcon,
  CheckIcon,
  DotsThreeIcon,
  EnvelopeSimpleIcon,
  LinkSimpleIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";
import type { ConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import type { InboxRow } from "@/features/inbox/lib/inbox-types";
import { conversationName } from "@/features/inbox/lib/person/conversation-person";
import { acceptsReplies } from "@/features/support/lib/conversation-status";

export interface RowMenuProps {
  actions: ConversationActions;
  row: InboxRow;
  viewerId: string | undefined;
}

function CloseButton({ actions, row }: Omit<RowMenuProps, "viewerId">) {
  const isActive = acceptsReplies(row.status);
  const label = isActive ? "Close" : "Reopen";
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={`${label} the conversation with ${conversationName(row)}`}
            iconOnly
            onClick={() =>
              isActive ? actions.close(row) : actions.reopen(row)
            }
            size="sm"
            variant="ghost"
          />
        }
      >
        {isActive ? (
          <CheckIcon aria-hidden="true" />
        ) : (
          <ArrowCounterClockwiseIcon aria-hidden="true" />
        )}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function RowMenu({ actions, row, viewerId }: RowMenuProps) {
  const isActive = acceptsReplies(row.status);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`More for ${conversationName(row)}`}
            iconOnly
            size="sm"
            variant="ghost"
          />
        }
      >
        <DotsThreeIcon aria-hidden="true" weight="bold" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {isActive && viewerId && row.assignedTo !== viewerId ? (
          <DropdownMenuItem onClick={() => actions.assign(row._id, viewerId)}>
            <UserPlusIcon aria-hidden="true" />
            Assign to me
          </DropdownMenuItem>
        ) : null}
        {isActive && row.adminUnreadCount === 0 ? (
          <DropdownMenuItem onClick={() => actions.markUnread(row._id)}>
            <EnvelopeSimpleIcon aria-hidden="true" />
            Mark as unread
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={() => actions.copyLink(row._id)}>
          <LinkSimpleIcon aria-hidden="true" />
          Copy link
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => (isActive ? actions.close(row) : actions.reopen(row))}
        >
          {isActive ? (
            <CheckIcon aria-hidden="true" />
          ) : (
            <ArrowCounterClockwiseIcon aria-hidden="true" />
          )}
          {isActive ? "Close conversation" : "Reopen conversation"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Appear over the time on hover and focus. Touch keeps the menu in sight. */
export function RowActions(props: RowMenuProps) {
  return (
    <div className="absolute inset-y-0 right-1.5 flex items-center transition-opacity duration-(--duration-fast) pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 pointer-fine:group-has-focus-visible/row:opacity-100 pointer-fine:has-data-popup-open:opacity-100">
      <span className="pointer-coarse:hidden">
        <CloseButton actions={props.actions} row={props.row} />
      </span>
      <RowMenu {...props} />
    </div>
  );
}
