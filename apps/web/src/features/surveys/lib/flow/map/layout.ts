import type { FlowQuestion, SurveyEnding } from "@reflet/survey-core";
import { endingsOf, sortByOrder } from "@reflet/survey-core";
import type { FlowConnection } from "@/features/surveys/lib/flow/map/connections";
import {
  endingNodeId,
  flowConnections,
  START_NODE_ID,
} from "@/features/surveys/lib/flow/map/connections";

interface Slot {
  id: string;
  /** Counted from the default path, which is lane 0. */
  lane: number;
  /** Counted from Start, which is level 0. */
  level: number;
}

/** A place on the grid of the map. Where that is in pixels depends on the cards. */
export type FlowSlot =
  | (Slot & { kind: "start" })
  | (Slot & { kind: "question"; questionId: string })
  | (Slot & { endingId: string; kind: "ending" });

/** Rules fan out beside their question: first left, second right, then further out. */
const ruleLaneOffset = (ruleIndex: number): number =>
  ruleIndex % 2 === 0 ? -(ruleIndex / 2 + 1) : (ruleIndex + 1) / 2;

const nearestFreeLane = (used: ReadonlySet<number>, preferred: number) => {
  for (let distance = 0; ; distance++) {
    if (!used.has(preferred + distance)) {
      return preferred + distance;
    }
    if (!used.has(preferred - distance)) {
      return preferred - distance;
    }
  }
};

interface Flow {
  connections: readonly FlowConnection[];
  endings: readonly SurveyEnding[];
  sorted: readonly FlowQuestion[];
}

type Levels = ReadonlyMap<string, number>;

/** Questions sit by their longest path from Start, endings share the last one. */
const levelsOf = ({ connections, endings, sorted }: Flow): Levels => {
  const levels = new Map<string, number>([[START_NODE_ID, 0]]);
  let previousLevel = 0;
  for (const question of sorted) {
    const incomingLevels = connections
      .filter((connection) => connection.target === question._id)
      .map((connection) => levels.get(connection.source) ?? 0);
    const level =
      incomingLevels.length > 0
        ? Math.max(...incomingLevels) + 1
        : previousLevel + 1;
    levels.set(question._id, level);
    previousLevel = level;
  }
  const endingLevel = Math.max(0, ...levels.values()) + 1;
  for (const ending of endings) {
    levels.set(endingNodeId(ending.id), endingLevel);
  }
  return levels;
};

/** Gives out lanes, one step per place. The first claim on a step holds. */
const lanePlacer = (levels: Levels) => {
  const lanes = new Map<string, number>();
  const usedLanesByLevel = new Map<number, Set<number>>();
  const place = (nodeId: string, preferredLane: number) => {
    if (lanes.has(nodeId)) {
      return;
    }
    const level = levels.get(nodeId) ?? 0;
    const used = usedLanesByLevel.get(level) ?? new Set<number>();
    const lane = nearestFreeLane(used, preferredLane);
    used.add(lane);
    usedLanesByLevel.set(level, used);
    lanes.set(nodeId, lane);
  };
  return { place, lanes };
};

/** The default path goes straight down; what rules lead to fans out beside it. */
const lanesOf = ({ connections, endings, sorted }: Flow, levels: Levels) => {
  const { place, lanes } = lanePlacer(levels);
  const placeTargetsOf = (nodeId: string) => {
    const lane = lanes.get(nodeId) ?? 0;
    const outgoing = connections.filter(({ source }) => source === nodeId);
    for (const connection of outgoing) {
      if (connection.kind !== "rule") {
        place(connection.target, lane);
      }
    }
    for (const connection of outgoing) {
      if (connection.kind === "rule") {
        place(connection.target, lane + ruleLaneOffset(connection.ruleIndex));
      }
    }
  };

  place(START_NODE_ID, 0);
  placeTargetsOf(START_NODE_ID);
  let previousLane = 0;
  for (const question of sorted) {
    place(question._id, previousLane);
    previousLane = lanes.get(question._id) ?? previousLane;
    placeTargetsOf(question._id);
  }
  for (const ending of endings) {
    place(endingNodeId(ending.id), 0);
  }
  return lanes;
};

/** Places the flow from top to bottom: Start, the questions, then every ending. */
export const layoutSurveyFlow = (
  questions: readonly FlowQuestion[],
  storedEndings?: readonly SurveyEnding[]
): FlowSlot[] => {
  const sorted = sortByOrder(questions);
  const endings = endingsOf(storedEndings);
  const connections = flowConnections(sorted, endings);
  const flow: Flow = { connections, endings, sorted };
  const levels = levelsOf(flow);
  const lanes = lanesOf(flow, levels);

  const at = (nodeId: string) => ({
    id: nodeId,
    lane: lanes.get(nodeId) ?? 0,
    level: levels.get(nodeId) ?? 0,
  });
  return [
    { ...at(START_NODE_ID), kind: "start" },
    ...sorted.map(
      ({ _id }): FlowSlot => ({
        ...at(_id),
        kind: "question",
        questionId: _id,
      })
    ),
    ...endings.map(
      ({ id }): FlowSlot => ({
        ...at(endingNodeId(id)),
        endingId: id,
        kind: "ending",
      })
    ),
  ];
};
