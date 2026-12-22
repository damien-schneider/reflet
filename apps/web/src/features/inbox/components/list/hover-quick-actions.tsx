"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowCounterClockwise,
  CheckCircle,
  UserCirclePlus,
  XCircle,
} from "@phosphor-icons/react";
import type { ConversationStatus } from "@/features/support/lib/conversation-status";
import { acceptsReplies } from "@/features/support/lib/conversation-status";

interface RowActions {
  /** Missing when the conversation is already assigned to the viewer. */
  onAssignToMe?: () => void;
  onStatusChange: (status: ConversationStatus) => void;
}

interface QuickAction {
  icon: Icon;
  iconClassName: string;
  label: string;
  run: () => void;
}

function statusActionsFor(status: string, actions: RowActions): QuickAction[] {
  if (!acceptsReplies(status)) {
    return [
      {
        icon: ArrowCounterClockwise,
        iconClassName: "text-muted-foreground",
        label: "Reopen",
        run: () => actions.onStatusChange("open"),
      },
    ];
  }
  return [
    {
      icon: CheckCircle,
      iconClassName: "text-success-text",
      label: "Resolve",
      run: () => actions.onStatusChange("resolved"),
    },
    {
      icon: XCircle,
      iconClassName: "text-muted-foreground",
      label: "Close",
      run: () => actions.onStatusChange("closed"),
    },
  ];
}

function quickActionsFor(status: string, actions: RowActions): QuickAction[] {
  const statusActions = statusActionsFor(status, actions);
  if (!actions.onAssignToMe) {
    return statusActions;
  }
  return [
    ...statusActions,
    {
      icon: UserCirclePlus,
      iconClassName: "text-brand-text",
      label: "Assign to me",
      run: actions.onAssignToMe,
    },
  ];
}

export function HoverQuickActions({
  actions,
  className,
  status,
}: {
  actions: RowActions;
  className?: string;
  status: string;
}) {
  return (
    <div
      className={cn(
        "bg-accent flex items-center gap-0.5 rounded-lg opacity-0",
        "pointer-events-none group-focus-within/conversation:pointer-events-auto group-hover/conversation:pointer-events-auto",
        "group-focus-within/conversation:opacity-100 group-hover/conversation:opacity-100",
        "pointer-coarse:pointer-events-auto pointer-coarse:opacity-100",
        className
      )}
    >
      {quickActionsFor(status, actions).map(
        ({ icon: ActionIcon, iconClassName, label, run }) => (
          <Tooltip key={label}>
            <TooltipTrigger
              aria-label={label}
              render={
                <Button
                  iconOnly
                  onClick={(event) => {
                    event.stopPropagation();
                    run();
                  }}
                  size="xs"
                  variant="ghost"
                />
              }
            >
              <ActionIcon aria-hidden className={iconClassName} />
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        )
      )}
    </div>
  );
}
