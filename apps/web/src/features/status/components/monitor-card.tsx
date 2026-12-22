"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Badge } from "@ctrl-ui/react/ui/badge";
import { Card, CardContent } from "@ctrl-ui/react/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { toast } from "@ctrl-ui/react/ui/toast";
import {
  DotsThree,
  Pause,
  PencilSimple,
  Play,
  Trash,
} from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { MonitorEdits } from "@/features/status/components/edit-monitor-dialog";
import { EditMonitorDialog } from "@/features/status/components/edit-monitor-dialog";
import { ResponseTimeChart } from "@/features/status/components/response-time-chart";
import { StatusDot } from "@/features/status/components/status-dot";
import { UptimeBar } from "@/features/status/components/uptime-bar";
import type { MonitorStatus } from "@/features/status/lib/status-meta";
import {
  formatLatency,
  MONITOR_STATUS_LABEL,
  MONITOR_STATUS_TEXT_CLASS,
} from "@/features/status/lib/status-meta";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface UptimeData {
  days: Array<{ date: string; uptimePercentage: number | null }>;
  overallUptime: number | null;
}

const CHECK_INTERVALS = [
  { label: "Every minute", value: 1 },
  { label: "Every 5 minutes", value: 5 },
  { label: "Every 10 minutes", value: 10 },
  { label: "Every 30 minutes", value: 30 },
] as const;

const SLOW_RESPONSE_THRESHOLD_OFF = 0;

const SLOW_RESPONSE_THRESHOLDS = [
  { label: "Never", value: SLOW_RESPONSE_THRESHOLD_OFF },
  { label: "Slower than 500 ms", value: 500 },
  { label: "Slower than 1 s", value: 1000 },
  { label: "Slower than 2 s", value: 2000 },
  { label: "Slower than 5 s", value: 5000 },
] as const;

type MonitorChanges = Partial<MonitorEdits> & {
  checkIntervalMinutes?: number;
  degradedResponseTimeMs?: number | null;
  isPublic?: boolean;
};

interface Monitor {
  _id: Id<"statusMonitors">;
  bodyKeyword?: string;
  checkIntervalMinutes: number;
  degradedResponseTimeMs?: number;
  expectedStatusCodes?: number[];
  groupName?: string;
  isPublic: boolean;
  lastResponseTimeMs?: number;
  latencyByHour: Array<{ hourStart: number; responseTimeMs: number }>;
  name: string;
  status: MonitorStatus;
  url: string;
}

interface MonitorActions {
  onDelete: (id: Id<"statusMonitors">) => Promise<unknown>;
  onPausedChange: (
    id: Id<"statusMonitors">,
    paused: boolean
  ) => Promise<unknown>;
  onUpdate: (
    id: Id<"statusMonitors">,
    changes: MonitorChanges
  ) => Promise<unknown>;
}

export type MonitorManagement = MonitorActions & {
  groupNames: string[];
  isPro: boolean;
};

interface MonitorCardProps {
  /** Admins manage monitors; everyone else on the team only reads them. */
  manage?: MonitorManagement;
  monitor: Monitor;
  uptimeData?: UptimeData;
}

export function MonitorCard({ manage, monitor, uptimeData }: MonitorCardProps) {
  return (
    <section aria-label={monitor.name} className="space-y-3">
      <Card>
        <CardContent className="flex items-center gap-3">
          <StatusDot status={monitor.status} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <h3 className="truncate text-sm font-medium" title={monitor.name}>
                {monitor.name}
              </h3>
              <span
                className={cn(
                  "shrink-0 text-xs font-medium",
                  MONITOR_STATUS_TEXT_CLASS[monitor.status]
                )}
              >
                {MONITOR_STATUS_LABEL[monitor.status]}
              </span>
            </div>
            <p
              className="text-muted-foreground truncate text-xs"
              title={monitor.url}
            >
              {monitor.url}
            </p>
          </div>

          <div className="hidden items-center gap-3 sm:flex">
            {monitor.lastResponseTimeMs !== undefined && (
              <span className="text-muted-foreground text-xs tabular-nums">
                {formatLatency(monitor.lastResponseTimeMs)}
              </span>
            )}
            <Badge size="sm" variant="outline">
              Every{" "}
              <span className="tabular-nums">
                {monitor.checkIntervalMinutes}
              </span>{" "}
              min
            </Badge>
          </div>

          {manage && <MonitorActionsMenu manage={manage} monitor={monitor} />}
        </CardContent>
      </Card>

      {uptimeData && (
        <UptimeBar
          days={uptimeData.days}
          overallUptime={uptimeData.overallUptime}
        />
      )}
      <ResponseTimeChart
        lastResponseTimeMs={monitor.lastResponseTimeMs}
        latencyByHour={monitor.latencyByHour}
      />
    </section>
  );
}

const toastOnFailure = (action: Promise<unknown>, failure: string): void => {
  action.catch((error: unknown) => {
    toast.error(convexErrorMessage(error, failure));
  });
};

function MonitorActionsMenu({
  manage,
  monitor,
}: Required<Pick<MonitorCardProps, "manage" | "monitor">>) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const update = (changes: MonitorChanges) =>
    toastOnFailure(
      manage.onUpdate(monitor._id, changes),
      "Couldn’t update the monitor. Try again."
    );
  const setPaused = (paused: boolean) =>
    toastOnFailure(
      manage.onPausedChange(monitor._id, paused),
      paused
        ? "Couldn’t pause checks. Try again."
        : "Couldn’t resume checks. Try again."
    );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${monitor.name}`}
          iconOnly
          size="sm"
          variant="ghost"
        >
          <DotsThree />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setIsEditOpen(true)}>
            <PencilSimple className="size-4" />
            Edit monitor…
          </DropdownMenuItem>
          {monitor.status === "paused" ? (
            <DropdownMenuItem onClick={() => setPaused(false)}>
              <Play className="size-4" />
              Resume checks
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setPaused(true)}>
              <Pause className="size-4" />
              Pause checks
            </DropdownMenuItem>
          )}
          <DropdownMenuCheckboxItem
            checked={monitor.isPublic}
            onCheckedChange={(isPublic) => update({ isPublic })}
          >
            Show on status page
          </DropdownMenuCheckboxItem>
          {manage.isPro && (
            <CheckIntervalMenuGroup monitor={monitor} onUpdate={update} />
          )}
          <SlowResponseMenuGroup monitor={monitor} onUpdate={update} />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setIsConfirmOpen(true)}
            tone="danger"
          >
            <Trash className="size-4" />
            Delete monitor
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DestructiveConfirmDialog
        confirmLabel="Delete monitor"
        description="Checks stop and the monitor disappears from your public status page. This can’t be undone."
        onConfirm={() =>
          toastOnFailure(
            manage.onDelete(monitor._id),
            "Couldn’t delete the monitor. Try again."
          )
        }
        onOpenChange={setIsConfirmOpen}
        open={isConfirmOpen}
        title={`Delete ${monitor.name}?`}
      />
      <EditMonitorDialog
        groupNames={manage.groupNames}
        monitor={monitor}
        onOpenChange={setIsEditOpen}
        onSave={(edits) => manage.onUpdate(monitor._id, edits)}
        open={isEditOpen}
      />
    </>
  );
}

interface MenuGroupProps {
  monitor: Monitor;
  onUpdate: (changes: MonitorChanges) => void;
}

function CheckIntervalMenuGroup({ monitor, onUpdate }: MenuGroupProps) {
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuLabel>Check interval</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          onValueChange={(value: unknown) => {
            if (typeof value === "number") {
              onUpdate({ checkIntervalMinutes: value });
            }
          }}
          value={monitor.checkIntervalMinutes}
        >
          {CHECK_INTERVALS.map((interval) => (
            <DropdownMenuRadioItem key={interval.value} value={interval.value}>
              {interval.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuGroup>
    </>
  );
}

function SlowResponseMenuGroup({ monitor, onUpdate }: MenuGroupProps) {
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuLabel>Mark as degraded</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          onValueChange={(value: unknown) => {
            if (typeof value === "number") {
              onUpdate({
                degradedResponseTimeMs:
                  value === SLOW_RESPONSE_THRESHOLD_OFF ? null : value,
              });
            }
          }}
          value={monitor.degradedResponseTimeMs ?? SLOW_RESPONSE_THRESHOLD_OFF}
        >
          {SLOW_RESPONSE_THRESHOLDS.map((threshold) => (
            <DropdownMenuRadioItem
              key={threshold.value}
              value={threshold.value}
            >
              {threshold.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuGroup>
    </>
  );
}
