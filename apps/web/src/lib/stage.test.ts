import { FEEDBACK_STATUS_VALUES } from "@reflet/backend/convex/shared/validators";
import { describe, expect, it } from "vitest";
import type { StageStatus, WorkspaceStage } from "@/lib/stage";
import {
  buildStageTrack,
  groupStages,
  orderStages,
  phaseOf,
  stageLabel,
  stagePublicWording,
} from "@/lib/stage";

const stage = (
  _id: string,
  semanticStatus: StageStatus,
  order = 0
): WorkspaceStage => ({ _id, name: _id, order, semanticStatus });

const STAGES = [
  stage("wont-do", "closed", 9),
  stage("shipped", "completed", 5),
  stage("building", "in_progress", 3),
  stage("testing", "in_progress", 4),
  stage("planned", "planned", 2),
  stage("backlog", "open", 0),
];

describe("stage meanings", () => {
  it("lights one more segment per step and none when closed", () => {
    expect(FEEDBACK_STATUS_VALUES.map((status) => phaseOf(status))).toEqual(
      FEEDBACK_STATUS_VALUES.map(
        (status) =>
          ({
            closed: 0,
            completed: 4,
            in_progress: 3,
            open: 0,
            planned: 2,
            under_review: 1,
          })[status]
      )
    );
  });

  it("names every status and words it for customers", () => {
    for (const status of FEEDBACK_STATUS_VALUES) {
      expect(stageLabel(status)).not.toBe("");
      expect(stagePublicWording(status)).toMatch(/\.$/);
    }
  });
});

describe("orderStages", () => {
  it("follows the lifecycle, then the workspace order, without mutating", () => {
    const input = [...STAGES];
    expect(orderStages(input).map((item) => item._id)).toEqual([
      "backlog",
      "planned",
      "building",
      "testing",
      "shipped",
      "wont-do",
    ]);
    expect(input).toEqual(STAGES);
  });
});

describe("groupStages", () => {
  it("groups by phase and leaves empty groups out", () => {
    const groups = groupStages(STAGES);
    expect(groups.map((group) => group.label)).toEqual([
      "Not started",
      "In progress",
      "Shipped",
      "Closed",
    ]);
    expect(groupStages([stage("a", "planned")])).toHaveLength(1);
  });
});

describe("buildStageTrack", () => {
  it("counts the position without closed stages", () => {
    const track = buildStageTrack(STAGES, "building");
    expect(track.position).toBe(3);
    expect(track.segments).toHaveLength(5);
    expect(track.segments.filter((segment) => segment.isLit)).toHaveLength(3);
    expect(track.next?._id).toBe("testing");
  });

  it("starts a phase where the group changes", () => {
    const track = buildStageTrack(STAGES, "building");
    expect(
      track.segments
        .filter((segment) => segment.isPhaseStart)
        .map((segment) => segment.stage._id)
    ).toEqual(["building", "shipped"]);
  });

  it("has no next stage once shipped", () => {
    expect(buildStageTrack(STAGES, "shipped").next).toBeNull();
  });

  it("lights nothing when closed and reopens at the first stage", () => {
    const track = buildStageTrack(STAGES, "wont-do");
    expect(track.isClosed).toBe(true);
    expect(track.position).toBeNull();
    expect(track.segments.some((segment) => segment.isLit)).toBe(false);
    expect(track.next?._id).toBe("backlog");
  });

  it("survives a stage that no longer exists", () => {
    const track = buildStageTrack(STAGES, undefined);
    expect(track.current).toBeNull();
    expect(track.isClosed).toBe(false);
    expect(track.next?._id).toBe("backlog");
  });
});
