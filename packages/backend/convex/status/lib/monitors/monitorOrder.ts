import type { Doc } from "../../../_generated/dataModel";

type OrderedMonitor = Pick<
  Doc<"statusMonitors">,
  "createdAt" | "groupName" | "groupOrder" | "order"
>;

const UNSET_POSITION = Number.POSITIVE_INFINITY;

// Infinity - Infinity is NaN, which is falsy, so two unset positions fall
// through to the next comparison.
const comparePositions = (a?: number, b?: number): number =>
  (a ?? UNSET_POSITION) - (b ?? UNSET_POSITION) || 0;

const compareGroups = (a: OrderedMonitor, b: OrderedMonitor): number => {
  if (a.groupName === undefined || b.groupName === undefined) {
    return (
      Number(a.groupName !== undefined) - Number(b.groupName !== undefined)
    );
  }
  return (
    comparePositions(a.groupOrder, b.groupOrder) ||
    a.groupName.localeCompare(b.groupName)
  );
};

/** Ungrouped monitors first, then each group, in the order the dashboard and status page share. */
export const sortInDisplayOrder = <Monitor extends OrderedMonitor>(
  monitors: Monitor[]
): Monitor[] =>
  [...monitors].sort(
    (a, b) =>
      compareGroups(a, b) ||
      comparePositions(a.order, b.order) ||
      a.createdAt - b.createdAt
  );
