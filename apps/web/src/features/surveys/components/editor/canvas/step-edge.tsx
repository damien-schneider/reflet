"use client";

import type { FlowKnobStyle } from "@ctrl-ui/react/knob-contracts/flow-knobs";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  FlowEdge,
  FlowEdgeLabel,
  FlowEdgeLabelChip,
} from "@ctrl-ui/react/ui/flow";
import { Plus } from "@phosphor-icons/react";
import type { EdgeProps } from "@xyflow/react";
import { AddStepPopover } from "@/features/surveys/components/editor/add-step/add-step-popover";
import type { StepFlowEdge } from "@/features/surveys/lib/flow/map/elements";
import { roundedPath } from "@/features/surveys/lib/flow/map/routes";

const SELECTED_KNOBS: FlowKnobStyle = {
  "--cui-flow-edge-label-border-color": "var(--brand)",
  "--cui-flow-edge-label-foreground": "var(--brand-text)",
  "--cui-flow-edge-stroke": "var(--brand)",
};

export function StepEdge({
  data,
  id,
  selected,
  sourceX,
  sourceY,
  targetX,
  targetY,
}: EdgeProps<StepFlowEdge>) {
  if (!data) {
    return null;
  }
  const { anchor, label, place, route, survey } = data;
  const path = roundedPath([
    { x: sourceX, y: sourceY },
    ...route.bends,
    { x: targetX, y: targetY },
  ]);
  const knobs = selected ? SELECTED_KNOBS : undefined;

  return (
    <>
      <FlowEdge id={id} path={path} style={knobs} />
      <FlowEdgeLabel
        className="gap-1"
        style={knobs}
        x={route.label.x}
        y={route.label.y}
      >
        {label ? (
          <FlowEdgeLabelChip className="max-w-36 truncate" title={label}>
            {label}
          </FlowEdgeLabelChip>
        ) : null}
        {survey.canEdit ? (
          <AddStepPopover
            anchor={anchor}
            survey={survey}
            trigger={
              <Button
                aria-label={`Add a question ${place}`}
                className="[--cui-button-height:1.375rem] [--cui-button-icon:0.75rem]"
                iconOnly
                shape="circle"
                size="xs"
                variant="surface"
              >
                <Plus aria-hidden="true" weight="bold" />
              </Button>
            }
          />
        ) : null}
      </FlowEdgeLabel>
    </>
  );
}
