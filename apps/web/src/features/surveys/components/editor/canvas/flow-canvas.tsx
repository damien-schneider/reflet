"use client";

import { Flow, FlowBackground, FlowControls } from "@ctrl-ui/react/ui/flow";
import type {
  EdgeTypes,
  FitViewOptions,
  NodeChangeset,
  NodeTypes,
} from "@xyflow/react";
import type { KeyboardEvent } from "react";
import { useState } from "react";
import {
  EndingNode,
  QuestionNode,
  StartNode,
} from "@/features/surveys/components/editor/canvas/flow-nodes";
import { StepEdge } from "@/features/surveys/components/editor/canvas/step-edge";
import { useConnectSteps } from "@/features/surveys/hooks/editor/steps/use-connect-steps";
import type { StepDeletion } from "@/features/surveys/hooks/editor/steps/use-delete-step";
import { useCanvasReveal } from "@/features/surveys/hooks/editor/use-canvas-reveal";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import type {
  StepFlowEdge,
  SurveyFlowNode,
} from "@/features/surveys/lib/flow/map/elements";
import {
  buildFlowEdges,
  buildFlowNodes,
  nodeIdOf,
  stepRefForNode,
} from "@/features/surveys/lib/flow/map/elements";
import { placeFlow } from "@/features/surveys/lib/flow/map/places";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import { isTyping } from "@/lib/typing-target";
import type { FlowStepRef } from "@/store/surveys";

const NODE_TYPES: NodeTypes = {
  ending: EndingNode,
  question: QuestionNode,
  start: StartNode,
};
const EDGE_TYPES: EdgeTypes = { step: StepEdge };
const DELETE_KEYS: ReadonlySet<string> = new Set(["Backspace", "Delete"]);
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 1.5;
const FIT_VIEW: FitViewOptions = { maxZoom: 1, padding: "7%" };
/** More levels than this at once are too small to read. */
const READABLE_LEVELS = 5;

/** A long survey opens on its first steps, a short one as a whole. */
const firstViewOf = ({ layout }: FlowModel): FitViewOptions => ({
  ...FIT_VIEW,
  nodes: layout.filter(({ level }) => level < READABLE_LEVELS),
});

/** The step a branch starts from, with that branch under the cursor. */
const branchRefOf = (
  model: FlowModel,
  { data }: StepFlowEdge
): FlowStepRef | null => {
  const source = model.questions.find(
    ({ _id }) => _id === data?.connection.source
  );
  return source && data?.connection.kind === "rule"
    ? {
        kind: "question",
        questionId: source._id,
        ruleId: data.connection.rule.id,
      }
    : null;
};

type Sizes = Record<string, { height: number; width: number }>;

const sizesFrom = (changes: NodeChangeset<SurveyFlowNode>): Sizes =>
  Object.fromEntries(
    changes
      .getByType("dimensions")
      .flatMap(({ dimensions, id }) => (dimensions ? [[id, dimensions]] : []))
  );

interface FlowSelection {
  nodeId: string | null;
  ruleId: string | undefined;
}

/** Cards are drawn, measured, and set apart by what they turned out to need. */
function useDrawnFlow(model: FlowModel, { nodeId, ruleId }: FlowSelection) {
  const [sizes, setSizes] = useState<Sizes>({});
  const places = placeFlow(model.layout, sizes);
  return {
    edges: buildFlowEdges({ model, places }, ruleId),
    measure: (changes: NodeChangeset<SurveyFlowNode>) => {
      const resized = sizesFrom(changes);
      if (Object.keys(resized).length > 0) {
        setSizes((previous) => ({ ...previous, ...resized }));
      }
    },
    nodes: buildFlowNodes({ model, places }, nodeId).map(
      (node): SurveyFlowNode => ({ ...node, measured: sizes[node.id] })
    ),
  };
}

interface FlowCanvasProps {
  deletion: StepDeletion;
  model: FlowModel;
  selection: FlowStepRef | null;
}

const MAP_OPTIONS = {
  deleteKeyCode: null,
  edgeTypes: EDGE_TYPES,
  /** A raised line runs across its own label. */
  elevateEdgesOnSelect: false,
  maxZoom: MAX_ZOOM,
  minZoom: MIN_ZOOM,
  nodesDraggable: false,
  nodeTypes: NODE_TYPES,
} as const;

/** The survey as a map: steps, and the lines people follow between them. */
export function FlowCanvas({ deletion, model, selection }: FlowCanvasProps) {
  const selectStep = useSelectStep();
  const connect = useConnectSteps(model);
  const { edges, measure, nodes } = useDrawnFlow(model, {
    nodeId: selection ? nodeIdOf(selection) : null,
    ruleId: selection?.kind === "question" ? selection.ruleId : undefined,
  });
  useCanvasReveal();
  // The first pick opens a pane over a third of the canvas, so the step moves in.
  const fromCanvas = { reveal: selection === null };

  const applyChanges = (changes: NodeChangeset<SurveyFlowNode>) => {
    const picked = changes.getByType("select").find(({ selected }) => selected);
    if (picked) {
      selectStep(stepRefForNode(model, picked.id), fromCanvas);
    }
    measure(changes);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      model.survey.canEdit &&
      DELETE_KEYS.has(event.key) &&
      selection &&
      !isTyping(event.nativeEvent)
    ) {
      event.preventDefault();
      deletion.request(selection);
    }
  };

  return (
    <Flow<SurveyFlowNode, StepFlowEdge>
      {...MAP_OPTIONS}
      aria-label="Map of the survey"
      className="[--cui-flow-background:transparent] [--xy-background-color:transparent]"
      edges={edges}
      fitView
      fitViewOptions={firstViewOf(model)}
      nodes={nodes}
      nodesConnectable={model.survey.canEdit}
      onConnect={({ source, target }) => connect(source, target)}
      onEdgeClick={(_, edge) => {
        const branch = branchRefOf(model, edge);
        if (branch) {
          selectStep(branch, fromCanvas);
        }
      }}
      onKeyDown={handleKeyDown}
      onNodesChange={applyChanges}
      onPaneClick={() => selectStep(null)}
    >
      <FlowBackground />
      <FlowControls
        fitViewLabel="Show the whole survey"
        fitViewOptions={FIT_VIEW}
        position="bottom-left"
      />
    </Flow>
  );
}
