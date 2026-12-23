import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { BoardStage, Lane } from "@/features/roadmap/lib/board";
import type { Neighbours } from "@/features/roadmap/lib/drag/move";

export type Direction = "down" | "left" | "right" | "up";

const DIRECTIONS: Partial<Record<string, Direction>> = {
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
};

export const directionOf = (key: string): Direction | undefined =>
  DIRECTIONS[key];

interface Place {
  index: number;
  lane: Lane;
  laneIndex: number;
}

function placeOf(lanes: readonly Lane[], requestId: string): Place | null {
  for (const [laneIndex, lane] of lanes.entries()) {
    const index = lane.requests.findIndex(({ _id }) => _id === requestId);
    if (index !== -1) {
      return { index, lane, laneIndex };
    }
  }
  return null;
}

/** The card an arrow key goes to. Left and right skip empty lanes. */
export function cardTowards(
  lanes: readonly Lane[],
  requestId: string,
  direction: Direction
): Id<"feedback"> | null {
  const place = placeOf(lanes, requestId);
  if (!place) {
    return null;
  }
  const { index, lane, laneIndex } = place;
  if (direction === "up" || direction === "down") {
    return lane.requests[index + (direction === "up" ? -1 : 1)]?._id ?? null;
  }
  const others =
    direction === "left"
      ? lanes.slice(0, laneIndex).reverse()
      : lanes.slice(laneIndex + 1);
  const next = others.find(({ requests }) => requests.length > 0);
  return (next?.requests[index] ?? next?.requests.at(-1))?._id ?? null;
}

export type KeyboardMove = Neighbours & { stage: BoardStage };

/** Where Shift and an arrow key take a card. Null at the edge of the board. */
export function moveTowards(
  lanes: readonly Lane[],
  requestId: string,
  direction: Direction
): KeyboardMove | null {
  const place = placeOf(lanes, requestId);
  if (!place) {
    return null;
  }
  const { index, lane, laneIndex } = place;
  if (direction === "left" || direction === "right") {
    const next = lanes[laneIndex + (direction === "left" ? -1 : 1)];
    return next ? { stage: next.stage } : null;
  }
  const neighbour = lane.requests[index + (direction === "up" ? -1 : 1)];
  if (!neighbour) {
    return null;
  }
  return direction === "up"
    ? { beforeId: neighbour._id, stage: lane.stage }
    : { afterId: neighbour._id, stage: lane.stage };
}

const STAGE_DIGIT = /^[1-9]$/;

/** 1 is the first lane. */
export const stageForDigit = (
  lanes: readonly Lane[],
  key: string
): BoardStage | null =>
  STAGE_DIGIT.test(key) ? (lanes[Number(key) - 1]?.stage ?? null) : null;
