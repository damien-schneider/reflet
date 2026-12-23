import { describe, expect, it } from "vitest";
import {
  aMonitor,
  monitorId,
} from "@/features/status/__tests__/monitor-fixture";
import {
  canMoveGroup,
  groupMonitors,
  moveGroup,
  moveMonitor,
  withGroupOrder,
} from "@/features/status/lib/health/monitor-groups";

const groups = groupMonitors([
  aMonitor({ id: "loose" }),
  aMonitor({ groupName: "Core", id: "a" }),
  aMonitor({ groupName: "Core", id: "b" }),
  aMonitor({ groupName: "Edge", id: "c" }),
]);

const names = (order: { groupName: string | null }[]) =>
  order.map((entry) => entry.groupName);

describe("monitor groups", () => {
  it("keeps monitors without a group first and lets only named groups move", () => {
    expect(names(groups)).toEqual([null, "Core", "Edge"]);
    expect(canMoveGroup(groups, 1, -1)).toBe(false);
    expect(canMoveGroup(groups, 1, 1)).toBe(true);
    expect(canMoveGroup(groups, 2, 1)).toBe(false);
    expect(names(moveGroup(groups, 1, 1))).toEqual([null, "Edge", "Core"]);
  });

  it("moves a monitor one step inside its own group", () => {
    const moved = moveMonitor(groups, monitorId("b"), -1);
    expect(moved.map((entry) => entry.monitorIds)).toEqual([
      ["loose"],
      ["b", "a"],
      ["c"],
    ]);
    expect(moveMonitor(groups, monitorId("c"), 1)).toEqual(
      moveMonitor(groups, monitorId("c"), -1)
    );
  });

  it("replaces the order of one group", () => {
    const next = withGroupOrder(groups, "Core", [
      monitorId("b"),
      monitorId("a"),
    ]);
    expect(next[1]?.monitorIds).toEqual(["b", "a"]);
    expect(next[0]?.monitorIds).toEqual(["loose"]);
  });
});
