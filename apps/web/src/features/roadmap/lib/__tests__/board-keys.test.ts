import { describe, expect, it } from "vitest";
import { buildLanes } from "@/features/roadmap/lib/board";
import { NO_FILTERS } from "@/features/roadmap/lib/board-filters";
import {
  cardTowards,
  directionOf,
  moveTowards,
  stageForDigit,
} from "@/features/roadmap/lib/board-keys";
import {
  makeBoard,
  requestId,
} from "@/features/roadmap/lib/testing/board-fixtures";

const { backlog, planned, requests, stages } = makeBoard();
const lanes = buildLanes(stages, requests, NO_FILTERS);

describe("looking around", () => {
  it("goes up and down, and stops at the ends", () => {
    expect(cardTowards(lanes, "a", "down")).toBe(requestId("b"));
    expect(cardTowards(lanes, "a", "up")).toBeNull();
    expect(cardTowards(lanes, "c", "down")).toBeNull();
  });

  it("skips an empty lane, and lands on the closest card", () => {
    expect(cardTowards(lanes, "c", "right")).toBe(requestId("d"));
    expect(cardTowards(lanes, "d", "left")).toBe(requestId("a"));
    expect(cardTowards(lanes, "d", "right")).toBeNull();
  });
});

describe("moving", () => {
  it("goes into an empty lane, one at a time", () => {
    expect(moveTowards(lanes, "a", "right")).toEqual({ stage: planned });
    expect(moveTowards(lanes, "a", "left")).toBeNull();
  });

  it("trades places with the card above or below", () => {
    expect(moveTowards(lanes, "b", "up")).toEqual({
      beforeId: requestId("a"),
      stage: backlog,
    });
    expect(moveTowards(lanes, "b", "down")).toEqual({
      afterId: requestId("c"),
      stage: backlog,
    });
    expect(moveTowards(lanes, "c", "down")).toBeNull();
  });
});

it("numbers the lanes from one", () => {
  expect(stageForDigit(lanes, "2")).toBe(planned);
  expect(stageForDigit(lanes, "4")).toBeNull();
  expect(stageForDigit(lanes, "0")).toBeNull();
  expect(stageForDigit(lanes, "m")).toBeNull();
});

it("only reads the arrow keys", () => {
  expect(directionOf("ArrowLeft")).toBe("left");
  expect(directionOf("Enter")).toBeUndefined();
});
