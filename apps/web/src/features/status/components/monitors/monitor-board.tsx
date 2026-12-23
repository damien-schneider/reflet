"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { ArrowDown, ArrowUp } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { GroupHead } from "@/components/list/group-head";
import { SortableList } from "@/components/list/rows/sortable-list";
import { UptimeBoard } from "@/components/status/uptime/uptime-board";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import type { UptimeScrub } from "@/components/status/uptime/use-uptime-scrub";
import { MonitorRow } from "@/features/status/components/monitors/monitor-row";
import type { MonitorActions } from "@/features/status/hooks/use-monitor-actions";
import type {
  Monitor,
  UptimeByMonitor,
} from "@/features/status/lib/health/health-types";
import type {
  MonitorGroup,
  MoveDirection,
} from "@/features/status/lib/health/monitor-groups";
import {
  canMoveGroup,
  groupMonitors,
  moveGroup,
  moveMonitor,
  withGroupOrder,
} from "@/features/status/lib/health/monitor-groups";

const UNGROUPED_LABEL = "Other monitors";

interface GroupMoveProps {
  groups: MonitorGroup[];
  index: number;
  label: string;
  onMove: (direction: MoveDirection) => void;
}

function GroupMoveButtons({ groups, index, label, onMove }: GroupMoveProps) {
  return (
    <span className="flex opacity-0 transition-opacity duration-150 group-focus-within/head:opacity-100 group-hover/head:opacity-100 pointer-coarse:gap-4 pointer-coarse:opacity-100">
      <Button
        aria-label={`Move ${label} up`}
        disabled={!canMoveGroup(groups, index, -1)}
        focusableWhenDisabled
        iconOnly
        onClick={() => onMove(-1)}
        size="xs"
        variant="ghost"
      >
        <ArrowUp aria-hidden="true" />
      </Button>
      <Button
        aria-label={`Move ${label} down`}
        disabled={!canMoveGroup(groups, index, 1)}
        focusableWhenDisabled
        iconOnly
        onClick={() => onMove(1)}
        size="xs"
        variant="ghost"
      >
        <ArrowDown aria-hidden="true" />
      </Button>
    </span>
  );
}

interface MonitorBoardProps {
  /** Admins only. */
  actions?: MonitorActions;
  monitors: Monitor[];
  onOpen: (monitor: Monitor) => void;
  onOpenDay: (monitor: Monitor, day: UptimeDay) => void;
  scrub: UptimeScrub;
  uptime?: UptimeByMonitor;
}

/** Every monitor in its group, over one shared axis. */
export function MonitorBoard({
  actions,
  monitors,
  onOpen,
  onOpenDay,
  scrub,
  uptime,
}: MonitorBoardProps) {
  const groups = groupMonitors(monitors);
  const hasNamedGroups = groups.some((group) => group.groupName !== null);

  const renderRow = (group: MonitorGroup) => (monitor: Monitor) => {
    const position = group.monitors.indexOf(monitor);
    return (
      <MonitorRow
        menu={
          actions && {
            actions,
            canMove: {
              down: position < group.monitors.length - 1,
              up: position > 0,
            },
            onMove: (direction) =>
              actions.saveOrder(moveMonitor(groups, monitor._id, direction)),
          }
        }
        monitor={monitor}
        onOpen={() => onOpen(monitor)}
        onOpenDay={onOpenDay}
        scrub={scrub}
        uptime={uptime && (uptime[monitor._id]?.days ?? [])}
      />
    );
  };

  return (
    <UptimeBoard scrub={scrub}>
      {groups.map((group, index) => (
        <MonitorGroupSection
          group={group}
          head={
            hasNamedGroups ? (
              <div className="group/head flex items-center gap-1">
                <GroupHead label={group.groupName ?? UNGROUPED_LABEL} />
                {actions && group.groupName !== null ? (
                  <GroupMoveButtons
                    groups={groups}
                    index={index}
                    label={group.groupName}
                    onMove={(direction) =>
                      actions.saveOrder(moveGroup(groups, index, direction))
                    }
                  />
                ) : null}
              </div>
            ) : null
          }
          key={group.groupName ?? ""}
          onReorder={
            actions
              ? (ids) =>
                  actions.saveOrder(
                    withGroupOrder(groups, group.groupName, ids)
                  )
              : undefined
          }
          renderRow={renderRow(group)}
        />
      ))}
    </UptimeBoard>
  );
}

interface MonitorGroupSectionProps {
  group: MonitorGroup;
  head: ReactNode;
  onReorder?: (ids: Monitor["_id"][]) => void;
  renderRow: (monitor: Monitor) => ReactNode;
}

function MonitorGroupSection({
  group,
  head,
  onReorder,
  renderRow,
}: MonitorGroupSectionProps) {
  return (
    <section
      aria-label={group.groupName ?? "Monitors"}
      className="flex flex-col gap-3"
    >
      {head}
      {onReorder ? (
        <SortableList
          handleClassName="-start-6 top-0"
          items={group.monitors.map((monitor) => ({
            id: monitor._id,
            monitor,
            name: monitor.name,
          }))}
          noun="monitor"
          onReorder={onReorder}
          renderItem={({ monitor }) => renderRow(monitor)}
          spacing="wide"
        />
      ) : (
        <ul className="flex flex-col gap-5.5">
          {group.monitors.map((monitor) => (
            <li key={monitor._id}>{renderRow(monitor)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
