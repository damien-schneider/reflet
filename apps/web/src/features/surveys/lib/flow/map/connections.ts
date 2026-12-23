import type {
  FlowQuestion,
  FlowTarget,
  LogicRule,
  SurveyEnding,
} from "@reflet/survey-core";
import {
  DEFAULT_ENDING,
  endingsOf,
  flowEdges,
  sortByOrder,
} from "@reflet/survey-core";

export const START_NODE_ID = "start";

export const endingNodeId = (endingId: string): string => `ending:${endingId}`;

export type FlowConnection =
  | { id: string; kind: "start"; source: string; target: string }
  | {
      id: string;
      kind: "default";
      source: string;
      target: string;
      /** The question chose this target explicitly with `next`. */
      isExplicit: boolean;
    }
  | {
      id: string;
      kind: "rule";
      rule: LogicRule;
      ruleIndex: number;
      source: string;
      target: string;
    };

type StepEdge = ReturnType<typeof flowEdges>[number];

interface Flow {
  endings: readonly SurveyEnding[];
  sorted: readonly FlowQuestion[];
}

/** Backward jumps lead nowhere: a running survey ignores them. */
const nodeIdForTarget = (
  target: FlowTarget,
  fromOrder: number,
  { endings, sorted }: Flow
): string | null => {
  if (target.kind === "ending") {
    const ending =
      endings.find((candidate) => candidate.id === target.endingId) ??
      endings[0];
    return ending ? endingNodeId(ending.id) : null;
  }
  const question = sorted.find(
    (candidate) => candidate._id === target.questionId
  );
  return question && question.order > fromOrder ? question._id : null;
};

const connectionOf = (
  edge: StepEdge,
  ruleIndex: number,
  flow: Flow
): FlowConnection | null => {
  const source = flow.sorted.find((candidate) => candidate._id === edge.from);
  const target = nodeIdForTarget(edge.target, source?.order ?? 0, flow);
  if (target === null) {
    return null;
  }
  return edge.kind === "rule"
    ? {
        id: `${edge.from}->rule:${edge.rule.id}`,
        kind: "rule",
        rule: edge.rule,
        ruleIndex,
        source: edge.from,
        target,
      }
    : {
        id: `${edge.from}->default`,
        isExplicit: source?.next !== undefined,
        kind: "default",
        source: edge.from,
        target,
      };
};

const startConnection = ({ endings, sorted }: Flow): FlowConnection => {
  const target =
    sorted[0]?._id ?? endingNodeId(endings[0]?.id ?? DEFAULT_ENDING.id);
  return {
    id: `${START_NODE_ID}->${target}`,
    kind: "start",
    source: START_NODE_ID,
    target,
  };
};

/** Every way through the survey, as links between two steps. */
export const flowConnections = (
  questions: readonly FlowQuestion[],
  storedEndings?: readonly SurveyEnding[]
): FlowConnection[] => {
  const flow: Flow = {
    endings: endingsOf(storedEndings),
    sorted: sortByOrder(questions),
  };
  const connections: FlowConnection[] = [startConnection(flow)];
  const drawnRules = new Map<string, number>();
  for (const edge of flowEdges([...flow.sorted], [...flow.endings])) {
    const ruleIndex = drawnRules.get(edge.from) ?? 0;
    const connection = connectionOf(edge, ruleIndex, flow);
    if (connection) {
      connections.push(connection);
    }
    if (connection?.kind === "rule") {
      drawnRules.set(edge.from, ruleIndex + 1);
    }
  }
  return connections;
};
