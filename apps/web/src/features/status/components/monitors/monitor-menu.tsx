"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { toast } from "@ctrl-ui/react/ui/toast";
import {
  ArrowDown,
  ArrowUp,
  DotsThree,
  Eye,
  EyeSlash,
  Pause,
  PencilSimple,
  Play,
  Trash,
} from "@phosphor-icons/react";
import { publicNameProblem } from "@reflet/backend/convex/status/lib/monitors/monitor_name";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { MonitorActions } from "@/features/status/hooks/use-monitor-actions";
import type { Monitor } from "@/features/status/lib/health/health-types";
import type { MoveDirection } from "@/features/status/lib/health/monitor-groups";

interface DeleteMonitorDialogProps {
  monitor: Monitor;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function DeleteMonitorDialog({
  monitor,
  ...dialog
}: DeleteMonitorDialogProps) {
  return (
    <DestructiveConfirmDialog
      {...dialog}
      confirmLabel="Delete monitor"
      description="The checks stop, its history goes away and it leaves the public page. This can’t be undone."
      title={`Delete ${monitor.name}?`}
    />
  );
}

export interface MonitorMenuProps {
  actions: MonitorActions;
  canMove: { down: boolean; up: boolean };
  monitor: Monitor;
  onEdit: () => void;
  onMove: (direction: MoveDirection) => void;
}

/** The same actions as the sheet, one click from the row. */
export function MonitorMenu({
  actions,
  canMove,
  monitor,
  onEdit,
  onMove,
}: MonitorMenuProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const isPaused = monitor.status === "paused";
  const togglePublic = () => {
    const problem = monitor.isPublic ? null : publicNameProblem(monitor.name);
    if (problem) {
      toast.error(problem, {
        actionProps: { children: "Rename it", onClick: onEdit },
      });
      return;
    }
    actions.setPublic(monitor, !monitor.isPublic);
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${monitor.name}`}
          iconOnly
          size="xs"
          variant="ghost"
        >
          <DotsThree aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={onEdit}>
            <PencilSimple aria-hidden="true" />
            Edit monitor
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => actions.setPaused(monitor, !isPaused)}
          >
            {isPaused ? (
              <Play aria-hidden="true" />
            ) : (
              <Pause aria-hidden="true" />
            )}
            {isPaused ? "Resume checks" : "Pause checks"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={togglePublic}>
            {monitor.isPublic ? (
              <EyeSlash aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
            {monitor.isPublic
              ? "Hide from the public page"
              : "Show on the public page"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!canMove.up} onClick={() => onMove(-1)}>
            <ArrowUp aria-hidden="true" />
            Move up
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canMove.down} onClick={() => onMove(1)}>
            <ArrowDown aria-hidden="true" />
            Move down
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setIsConfirming(true)} tone="danger">
            <Trash aria-hidden="true" />
            Delete monitor
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteMonitorDialog
        monitor={monitor}
        onConfirm={() => actions.remove(monitor)}
        onOpenChange={setIsConfirming}
        open={isConfirming}
      />
    </>
  );
}
