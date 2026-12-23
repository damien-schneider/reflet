import type { FlowIssue, SurveyEnding } from "@reflet/survey-core";
import type { Edge, Node } from "@xyflow/react";
import type { InsertAnchor } from "@/features/surveys/hooks/editor/steps/use-step-actions";
import type { FlowConnection } from "@/features/surveys/lib/flow/map/connections";
import {
  endingNodeId,
  START_NODE_ID,
} from "@/features/surveys/lib/flow/map/connections";
import type { FlowPlace } from "@/features/surveys/lib/flow/map/places";
import type { FlowRoute } from "@/features/surveys/lib/flow/map/routes";
import { routeConnections } from "@/features/surveys/lib/flow/map/routes";
import type {
  FlowModel,
  FlowSurvey,
  QuestionStats,
} from "@/features/surveys/lib/flow/model";
import { describeRule } from "@/features/surveys/lib/flow/rules";
import type { FlowStepRef, SurveyQuestion } from "@/store/surveys";

export type StartFlowNode = Node<
  { started: number | null; survey: FlowSurvey },
  "start"
>;
export type QuestionFlowNode = Node<
  {
    issues: readonly FlowIssue[];
    number: number;
    question: SurveyQuestion;
    stats: QuestionStats | undefined;
  },
  "question"
>;
export type EndingFlowNode = Node<
  { ending: SurveyEnding; finished: number | null },
  "ending"
>;
export type SurveyFlowNode = StartFlowNode | QuestionFlowNode | EndingFlowNode;

export type StepFlowEdge = Edge<
  {
    anchor: InsertAnchor;
    connection: FlowConnection;
    /** What sends people this way; none when everybody goes. */
    label: string | null;
    /** For the add button: "between “A” and “B”". */
    place: string;
    route: FlowRoute;
    survey: FlowSurvey;
  },
  "step"
>;

export const stepName = ({ title }: Pick<SurveyQuestion, "title">): string =>
  title.trim() || "Untitled step";

export const endingName = ({ title }: Pick<SurveyEnding, "title">): string =>
  title.trim() || "Untitled ending";

export const nodeIdOf = (step: FlowStepRef): string => {
  if (step.kind === "start") {
    return START_NODE_ID;
  }
  return step.kind === "question"
    ? step.questionId
    : endingNodeId(step.endingId);
};

/** What is drawn, and where its cards stand. */
interface DrawnFlow {
  model: FlowModel;
  places: readonly FlowPlace[];
}

export const buildFlowNodes = (
  { model, places }: DrawnFlow,
  selectedNodeId: string | null
): SurveyFlowNode[] =>
  places.flatMap((place): SurveyFlowNode[] => {
    const shared = {
      draggable: false,
      id: place.id,
      position: { x: place.x, y: place.y },
      selected: place.id === selectedNodeId,
    };
    if (place.kind === "start") {
      const started = model.stats?.started ?? null;
      return [
        { ...shared, data: { started, survey: model.survey }, type: "start" },
      ];
    }
    if (place.kind === "ending") {
      const ending = model.endings.find(({ id }) => id === place.endingId);
      const finished = model.stats
        ? (model.stats.byEnding.get(place.endingId) ?? 0)
        : null;
      return ending
        ? [{ ...shared, data: { ending, finished }, type: "ending" }]
        : [];
    }
    const index = model.questions.findIndex((q) => q._id === place.questionId);
    const question = model.questions[index];
    return question
      ? [
          {
            ...shared,
            data: {
              issues: model.issuesByQuestion.get(question._id) ?? [],
              number: index + 1,
              question,
              stats: model.stats?.byQuestion.get(question._id),
            },
            type: "question",
          },
        ]
      : [];
  });

/** Where a step added on this connection goes, and which jump must lead to it. */
const insertAnchorFor = (
  model: Pick<FlowModel, "questions">,
  connection: FlowConnection
): InsertAnchor => {
  if (connection.kind === "start") {
    return { after: null };
  }
  const source = model.questions.find((q) => q._id === connection.source);
  if (!source) {
    return { after: undefined };
  }
  if (connection.kind === "rule") {
    return {
      after: source._id,
      splits: { questionId: source._id, ruleId: connection.rule.id },
    };
  }
  return connection.isExplicit
    ? { after: source._id, splits: { questionId: source._id } }
    : { after: source._id };
};

/** Where "Add a step" puts it: after what is selected, or at the end. */
export const reachableInsertAnchor = (
  model: Pick<FlowModel, "connections" | "questions">,
  selection: FlowStepRef | null
): InsertAnchor => {
  const sourceNodeId =
    selection?.kind === "start" || selection?.kind === "question"
      ? nodeIdOf(selection)
      : model.questions.at(-1)?._id;
  const defaultPath = model.connections.find(
    (connection) =>
      connection.source === sourceNodeId &&
      (connection.kind === "default" || connection.kind === "start")
  );
  return defaultPath
    ? insertAnchorFor(model, defaultPath)
    : { after: undefined };
};

const edgeLabel = (
  connection: FlowConnection,
  source: SurveyQuestion | undefined
): string | null => {
  if (!source || connection.kind === "start") {
    return null;
  }
  if (connection.kind === "rule") {
    return describeRule(connection.rule, source);
  }
  return (source.logic?.length ?? 0) > 0 ? "Everyone else" : null;
};

const placeOf = (
  source: SurveyQuestion | undefined,
  target: SurveyQuestion | undefined
): string => {
  const from = source ? `“${stepName(source)}”` : "the start";
  return target ? `between ${from} and “${stepName(target)}”` : `after ${from}`;
};

/** `ruleId` marks the branch being edited, so its line stands out. */
export const buildFlowEdges = (
  { model, places }: DrawnFlow,
  ruleId?: string
): StepFlowEdge[] => {
  const routes = routeConnections(places, model.connections);
  return model.connections.flatMap((connection): StepFlowEdge[] => {
    const route = routes.get(connection.id);
    if (!route) {
      return [];
    }
    const source = model.questions.find((q) => q._id === connection.source);
    const target = model.questions.find((q) => q._id === connection.target);
    return [
      {
        data: {
          anchor: insertAnchorFor(model, connection),
          connection,
          label: edgeLabel(connection, source),
          place: placeOf(source, target),
          route,
          survey: model.survey,
        },
        id: connection.id,
        selected: connection.kind === "rule" && connection.rule.id === ruleId,
        source: connection.source,
        target: connection.target,
        type: "step",
      },
    ];
  });
};

export const stepRefForNode = (
  model: FlowModel,
  nodeId: string
): FlowStepRef | null => {
  const place = model.layout.find((node) => node.id === nodeId);
  if (!place) {
    return null;
  }
  if (place.kind === "start") {
    return { kind: "start" };
  }
  if (place.kind === "ending") {
    return { endingId: place.endingId, kind: "ending" };
  }
  const question = model.questions.find((q) => q._id === place.questionId);
  return question ? { kind: "question", questionId: question._id } : null;
};
