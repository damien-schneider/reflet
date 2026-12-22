import type { FlowConnection } from "@/features/surveys/lib/flow/map/connections";
import type { FlowLayoutNode } from "@/features/surveys/lib/flow/map/layout";
import {
  FLOW_LANE_PITCH,
  FLOW_LEVEL_GAP,
  FLOW_LEVEL_PITCH,
  FLOW_NODE_MAX_HEIGHT,
  FLOW_NODE_WIDTH,
} from "@/features/surveys/lib/flow/map/layout";

/** Lines turn close to the cards and leave the middle of the gap to the words. */
const TURN_DISTANCE = 16;
const LABEL_DISTANCE = 40;
/** Lines that share a gutter stay this far apart. */
const GUTTER_STAGGER = 12;
const CORNER_RADIUS = 14;

export interface Point {
  x: number;
  y: number;
}

/** Where a line turns between two cards, and where its words sit. */
export interface FlowRoute {
  bends: Point[];
  label: Point;
}

interface Stop {
  center: number;
  lane: number;
  level: number;
  top: number;
}

const stopOf = ({ x, y }: FlowLayoutNode): Stop => ({
  center: x + FLOW_NODE_WIDTH / 2,
  lane: Math.round(x / FLOW_LANE_PITCH),
  level: Math.round(y / FLOW_LEVEL_PITCH),
  top: y,
});

const bottomOf = ({ top }: Stop): number => top + FLOW_NODE_MAX_HEIGHT;

/** Along the lane of the target: every branch gets its words above its own card. */
const throughTargetLane = (from: Stop, to: Stop): FlowRoute => {
  const turn = bottomOf(from) + TURN_DISTANCE;
  return {
    bends: [
      { x: from.center, y: turn },
      { x: to.center, y: turn },
    ],
    label: { x: to.center, y: bottomOf(from) + LABEL_DISTANCE },
  };
};

/** Along the lane of the source, for paths that come back together. */
const throughSourceLane = (from: Stop, to: Stop): FlowRoute => {
  const turn = to.top - TURN_DISTANCE;
  return {
    bends: [
      { x: from.center, y: turn },
      { x: to.center, y: turn },
    ],
    label: {
      x: from.center,
      y: bottomOf(from) + (FLOW_LEVEL_GAP - TURN_DISTANCE) / 2,
    },
  };
};

/** Between two lanes, when cards stand in the way in both. */
const throughGutter = (
  from: Stop,
  to: Stop,
  gutterIndex: number
): FlowRoute => {
  const side = gutterIndex % 2 === 0 ? 1 : -1;
  const stagger = Math.floor(gutterIndex / 2) * GUTTER_STAGGER;
  const x = from.center + side * (FLOW_LANE_PITCH / 2 + stagger);
  const leave = bottomOf(from) + TURN_DISTANCE;
  const arrive = to.top - TURN_DISTANCE;
  return {
    bends: [
      { x: from.center, y: leave },
      { x, y: leave },
      { x, y: arrive },
      { x: to.center, y: arrive },
    ],
    label: { x, y: bottomOf(from) + LABEL_DISTANCE },
  };
};

type Lane = "source" | "target";

const LANE_ROUTES = {
  source: throughSourceLane,
  target: throughTargetLane,
} as const;

/** The first lane without a card between the two steps. */
const openLane = (
  stops: readonly Stop[],
  [from, to]: readonly [Stop, Stop],
  preference: readonly Lane[]
): Lane | undefined =>
  preference.find((lane) => {
    const wanted = lane === "target" ? to.lane : from.lane;
    return !stops.some(
      (stop) =>
        stop.lane === wanted && stop.level > from.level && stop.level < to.level
    );
  });

/** Finds every line a way around the cards. Keyed by the id of the connection. */
export const routeConnections = (
  layout: readonly FlowLayoutNode[],
  connections: readonly FlowConnection[]
): Map<string, FlowRoute> => {
  const stops = new Map(layout.map((node) => [node.id, stopOf(node)]));
  const routes = new Map<string, FlowRoute>();
  const drawnPairs = new Set<string>();
  let gutterIndex = 0;

  for (const { id, source, target } of connections) {
    const from = stops.get(source);
    const to = stops.get(target);
    if (!(from && to)) {
      continue;
    }
    const pair = `${source}>${target}`;
    const hasBranches = connections.some(
      (other) => other.source === source && other.id !== id
    );
    const lane = drawnPairs.has(pair)
      ? undefined
      : openLane(
          [...stops.values()],
          [from, to],
          hasBranches ? ["target", "source"] : ["source", "target"]
        );
    drawnPairs.add(pair);
    if (lane) {
      routes.set(id, LANE_ROUTES[lane](from, to));
    } else {
      routes.set(id, throughGutter(from, to, gutterIndex));
      gutterIndex += 1;
    }
  }
  return routes;
};

const distance = (a: Point, b: Point): number =>
  Math.hypot(b.x - a.x, b.y - a.y);

const towards = (from: Point, to: Point, length: number): Point => {
  const share = length / distance(from, to);
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
  };
};

const at = ({ x, y }: Point): string => `${Math.round(x)} ${Math.round(y)}`;

/** An SVG path through the points with rounded corners. */
export const roundedPath = (points: readonly Point[]): string => {
  const stops = points.filter((point, index) => {
    const previous = points[index - 1];
    return !previous || distance(previous, point) > 0;
  });
  return stops
    .map((point, index) => {
      const previous = stops[index - 1];
      const next = stops[index + 1];
      if (!previous) {
        return `M${at(point)}`;
      }
      if (!next) {
        return `L${at(point)}`;
      }
      const radius = Math.min(
        CORNER_RADIUS,
        distance(previous, point) / 2,
        distance(point, next) / 2
      );
      const leave = towards(point, previous, radius);
      const arrive = towards(point, next, radius);
      return `L${at(leave)}Q${at(point)} ${at(arrive)}`;
    })
    .join("");
};
