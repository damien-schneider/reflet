import type {
  CollisionDetection,
  KeyboardCoordinateGetter,
  UniqueIdentifier,
} from "@dnd-kit/core";
import { closestCorners, pointerWithin } from "@dnd-kit/core";

/** A step of the stage map takes a card too, for lanes that are out of sight. */
const MAP_PREFIX = "map:";

/** Far enough to pass the middle of the next card. */
const VERTICAL_STEP = 96;

/** A card starts up to this far right of the lane it is in. */
const LANE_INSET = 24;

export const mapZoneId = (stageId: string): string => `${MAP_PREFIX}${stageId}`;

export const isMapZone = (id: UniqueIdentifier | undefined): boolean =>
  String(id ?? "").startsWith(MAP_PREFIX);

export const stageIdOf = (id: UniqueIdentifier | undefined): string =>
  String(id ?? "").replace(MAP_PREFIX, "");

/** Under the pointer, or for a keyboard the lane the card is closest to. */
export const detectZone: CollisionDetection = (args) => {
  if (args.pointerCoordinates) {
    const [map] = pointerWithin(args).filter(({ id }) => isMapZone(id));
    return map ? [map] : pointerWithin(args);
  }
  return closestCorners({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      ({ id }) => !isMapZone(id)
    ),
  });
};

/** Left and right jump a whole lane, up and down pass one card. */
export const laneCoordinates: KeyboardCoordinateGetter = (
  event,
  { context, currentCoordinates }
) => {
  if (event.code === "ArrowUp" || event.code === "ArrowDown") {
    const step = event.code === "ArrowUp" ? -VERTICAL_STEP : VERTICAL_STEP;
    return { ...currentCoordinates, y: currentCoordinates.y + step };
  }
  if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") {
    return;
  }
  const lefts = [...context.droppableRects]
    .filter(([id]) => !isMapZone(id))
    .map(([, rect]) => rect.left)
    .sort((a, b) => a - b);
  const x =
    event.code === "ArrowRight"
      ? lefts.find((left) => left > currentCoordinates.x + LANE_INSET)
      : lefts.findLast((left) => left < currentCoordinates.x - LANE_INSET);
  return x === undefined ? undefined : { ...currentCoordinates, x };
};
