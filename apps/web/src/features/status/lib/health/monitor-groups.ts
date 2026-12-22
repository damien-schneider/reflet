import type {
  Monitor,
  MonitorId,
} from "@/features/status/lib/health/health-types";

export interface MonitorGroup {
  /** `null` holds the monitors without a group, whatever groups are named. */
  groupName: string | null;
  monitors: Monitor[];
}

export interface GroupOrderEntry {
  groupName: string | null;
  monitorIds: MonitorId[];
}

export type MoveDirection = -1 | 1;

/** Keeps the order `listMonitors` returns: ungrouped first, then each group. */
export const groupMonitors = (monitors: readonly Monitor[]): MonitorGroup[] => {
  const groups = new Map<string | null, Monitor[]>();
  for (const monitor of monitors) {
    const groupName = monitor.groupName ?? null;
    const members = groups.get(groupName);
    if (members) {
      members.push(monitor);
    } else {
      groups.set(groupName, [monitor]);
    }
  }
  return [...groups].map(([groupName, members]) => ({
    groupName,
    monitors: members,
  }));
};

export const toGroupOrder = (
  groups: readonly MonitorGroup[]
): GroupOrderEntry[] =>
  groups.map(({ groupName, monitors }) => ({
    groupName,
    monitorIds: monitors.map((monitor) => monitor._id),
  }));

const swap = <Item>(
  items: readonly Item[],
  index: number,
  direction: MoveDirection
): Item[] => {
  const moved = items[index];
  const other = items[index + direction];
  if (moved === undefined || other === undefined) {
    return [...items];
  }
  return items.map((item, position) => {
    if (position === index) {
      return other;
    }
    return position === index + direction ? moved : item;
  });
};

/** The monitors without a group always come first, so only named groups move. */
export const canMoveGroup = (
  groups: readonly MonitorGroup[],
  index: number,
  direction: MoveDirection
): boolean =>
  [groups[index], groups[index + direction]].every(
    (group) => group !== undefined && group.groupName !== null
  );

export const moveGroup = (
  groups: readonly MonitorGroup[],
  index: number,
  direction: MoveDirection
): GroupOrderEntry[] => toGroupOrder(swap(groups, index, direction));

/** One step within its own group; dragging covers the longer way. */
export const moveMonitor = (
  groups: readonly MonitorGroup[],
  monitorId: MonitorId,
  direction: MoveDirection
): GroupOrderEntry[] =>
  toGroupOrder(groups).map((group) => {
    const index = group.monitorIds.indexOf(monitorId);
    return index === -1
      ? group
      : { ...group, monitorIds: swap(group.monitorIds, index, direction) };
  });

export const withGroupOrder = (
  groups: readonly MonitorGroup[],
  groupName: string | null,
  monitorIds: MonitorId[]
): GroupOrderEntry[] =>
  toGroupOrder(groups).map((group) =>
    group.groupName === groupName ? { ...group, monitorIds } : group
  );
