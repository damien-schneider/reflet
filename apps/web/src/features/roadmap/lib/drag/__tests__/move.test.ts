import { describe, expect, it } from "vitest";
import { buildLanes } from "@/features/roadmap/lib/board";
import { NO_FILTERS } from "@/features/roadmap/lib/board-filters";
import {
  applyMove,
  dropIndexAt,
  isSamePlace,
  neighboursAt,
} from "@/features/roadmap/lib/drag/move";
import {
  makeBoard,
  requestId,
} from "@/features/roadmap/lib/testing/board-fixtures";

const lanesOf = ({ requests, stages }: ReturnType<typeof makeBoard>) =>
  buildLanes(stages, requests, NO_FILTERS);

const titlesIn = (board: ReturnType<typeof makeBoard>, index: number) =>
  lanesOf(board)[index]?.requests.map(({ title }) => title);

describe("where a card lands", () => {
  it("counts the middles the pointer has passed", () => {
    expect(dropIndexAt([50, 150, 250], 20)).toBe(0);
    expect(dropIndexAt([50, 150, 250], 160)).toBe(2);
    expect(dropIndexAt([], 160)).toBe(0);
  });

  it("names the card below, or the last one at the end of the lane", () => {
    const lane = { requests: makeBoard().requests.slice(0, 3) };

    expect(neighboursAt(lane, "x", 1)).toEqual({ beforeId: requestId("b") });
    expect(neighboursAt(lane, "a", 0)).toEqual({ beforeId: requestId("b") });
    expect(neighboursAt(lane, "x", 3)).toEqual({ afterId: requestId("c") });
    expect(neighboursAt({ requests: [] }, "x", 0)).toEqual({});
  });

  it("knows when nothing would change", () => {
    const lane = { requests: makeBoard().requests.slice(0, 3) };

    expect(isSamePlace(lane, "b", 1)).toBe(true);
    expect(isSamePlace(lane, "b", 2)).toBe(false);
    expect(isSamePlace(lane, "x", 1)).toBe(false);
  });
});

describe("applyMove", () => {
  it("puts the card between two others", () => {
    const board = makeBoard();
    const requests = applyMove(board.requests, {
      beforeId: requestId("b"),
      feedbackId: requestId("d"),
      stage: board.backlog,
    });

    expect(titlesIn({ ...board, requests }, 0)).toEqual(["a", "d", "b", "c"]);
    expect(titlesIn({ ...board, requests }, 2)).toEqual([]);
  });

  it("reorders inside a lane, down to the end", () => {
    const board = makeBoard();
    const requests = applyMove(board.requests, {
      afterId: requestId("c"),
      feedbackId: requestId("a"),
      stage: board.backlog,
    });

    expect(titlesIn({ ...board, requests }, 0)).toEqual(["b", "c", "a"]);
  });

  it("takes the place its votes give it when no neighbour is named", () => {
    const board = makeBoard();
    const requests = applyMove(board.requests, {
      feedbackId: requestId("b"),
      stage: board.done,
    });

    expect(titlesIn({ ...board, requests }, 2)).toEqual(["b", "d"]);
  });

  it("wears the new stage everywhere", () => {
    const board = makeBoard();
    const moved = applyMove(board.requests, {
      feedbackId: requestId("a"),
      stage: board.done,
    }).find(({ _id }) => _id === requestId("a"));

    expect(moved?.status).toBe("completed");
    expect(moved?.organizationStatus?.name).toBe("Shipped");
  });
});
