import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { compareInLane } from "@reflet/backend/convex/roadmap/lane_order";
import type {
  BoardRequest,
  BoardStage,
  Lane,
} from "@/features/roadmap/lib/board";

type RequestId = Id<"feedback">;

/** The card right above or right below the new place. Neither: by votes. */
export interface Neighbours {
  afterId?: RequestId;
  beforeId?: RequestId;
}

export interface Move extends Neighbours {
  feedbackId: RequestId;
  stage: BoardStage;
}

/** How many card middles the pointer has passed, top to bottom. */
export const dropIndexAt = (
  cardMiddles: readonly number[],
  pointerY: number
): number => cardMiddles.filter((middle) => middle < pointerY).length;

/** Where the dragged card lands. `index` counts the other cards of the lane. */
export function neighboursAt(
  lane: Pick<Lane, "requests">,
  draggedId: string,
  index: number
): Neighbours {
  const others = lane.requests.filter(({ _id }) => _id !== draggedId);
  const below = others[index];
  if (below) {
    return { beforeId: below._id };
  }
  const above = others.at(-1);
  return above ? { afterId: above._id } : {};
}

/** Dropping a card where it already is changes nothing. */
export const isSamePlace = (
  lane: Pick<Lane, "requests">,
  draggedId: string,
  index: number
): boolean => lane.requests.findIndex(({ _id }) => _id === draggedId) === index;

function indexBetween(
  requests: readonly BoardRequest[],
  { afterId, beforeId }: Neighbours
): number {
  const before = requests.findIndex(({ _id }) => _id === beforeId);
  if (before !== -1) {
    return before;
  }
  return requests.findIndex(({ _id }) => _id === afterId) + 1;
}

const inStage = (request: BoardRequest, stage: BoardStage): BoardRequest => ({
  ...request,
  organizationStatus: {
    _id: stage._id,
    color: stage.color,
    icon: stage.icon,
    name: stage.name,
    semanticStatus: stage.semanticStatus,
  },
  organizationStatusId: stage._id,
  status: stage.semanticStatus,
});

/** What the list looks like after a move, until the server answers. */
export function applyMove(
  requests: readonly BoardRequest[],
  { feedbackId, stage, ...neighbours }: Move
): BoardRequest[] {
  const isPlaced = Boolean(neighbours.afterId ?? neighbours.beforeId);
  const target = requests
    .filter(
      ({ _id, organizationStatusId }) =>
        organizationStatusId === stage._id && _id !== feedbackId
    )
    .sort(compareInLane);
  const index = indexBetween(target, neighbours);
  const orders = new Map(
    isPlaced
      ? target.map(({ _id }, position) => [
          _id,
          position < index ? position : position + 1,
        ])
      : []
  );
  return requests.map((request) => {
    if (request._id === feedbackId) {
      return {
        ...inStage(request, stage),
        roadmapOrder: isPlaced ? index : undefined,
      };
    }
    const order = orders.get(request._id);
    return order === undefined ? request : { ...request, roadmapOrder: order };
  });
}
