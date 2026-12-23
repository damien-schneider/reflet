import { describe, expect, it } from "vitest";
import {
  closestStage,
  orderAfter,
  shiftStage,
} from "@/features/roadmap/lib/stage-order";
import {
  makeStage,
  stageId,
} from "@/features/roadmap/lib/testing/board-fixtures";

const stages = [
  makeStage("Backlog", "open"),
  makeStage("Triage", "under_review", 1),
  makeStage("In review", "under_review", 2),
  makeStage("Done", "completed", 3),
];

describe("shiftStage", () => {
  it("swaps two stages of one phase", () => {
    expect(shiftStage(stages, stageId("Triage"), "right")).toEqual(
      ["Backlog", "In review", "Triage", "Done"].map(stageId)
    );
  });

  it("never leaves the phase, because the phases follow each other", () => {
    expect(shiftStage(stages, stageId("Triage"), "left")).toBeNull();
    expect(shiftStage(stages, stageId("In review"), "right")).toBeNull();
    expect(shiftStage(stages, stageId("Backlog"), "left")).toBeNull();
  });
});

it("puts a new stage right after another one", () => {
  expect(orderAfter(stages, stageId("New"), stageId("Triage"))).toEqual(
    ["Backlog", "Triage", "New", "In review", "Done"].map(stageId)
  );
});

describe("closestStage", () => {
  it("is the one before, or the next for the first", () => {
    expect(closestStage(stages, stageId("Done"))?.name).toBe("In review");
    expect(closestStage(stages, stageId("Backlog"))?.name).toBe("Triage");
    expect(closestStage(stages.slice(0, 1), stageId("Backlog"))).toBeNull();
  });
});
