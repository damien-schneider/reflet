"use client";

import { FlowHandle } from "@ctrl-ui/react/ui/flow";
import { FlagCheckered } from "@phosphor-icons/react";
import type { NodeProps } from "@xyflow/react";
import { Position } from "@xyflow/react";
import { useFlowEditor } from "@/features/surveys/components/flow/flow-context";
import type { EndingFlowNode } from "@/features/surveys/components/flow/flow-elements";
import {
  NodeCard,
  NodeMenu,
  NodeRow,
  NodeSection,
} from "@/features/surveys/components/flow/nodes/node-card";

export function EndingNode({ data, selected }: NodeProps<EndingFlowNode>) {
  const { model, requestDelete } = useFlowEditor();
  const ending = model.endings.find(
    (candidate) => candidate.id === data.endingId
  );
  if (!ending) {
    return null;
  }
  const isOnlyEnding = model.endings.length === 1;
  const title = ending.title.trim() || "Untitled ending";

  return (
    <div>
      <FlowHandle position={Position.Left} type="target" />
      <NodeCard
        icon={FlagCheckered}
        isSelected={selected}
        menu={
          model.survey.canEdit ? (
            <NodeMenu
              actions={[
                {
                  disabled: isOnlyEnding,
                  isDestructive: true,
                  label: "Delete ending",
                  onSelect: () =>
                    requestDelete({ endingId: ending.id, kind: "ending" }),
                },
              ]}
              stepTitle={title}
            />
          ) : null
        }
        title={title}
      >
        <p className="text-muted-foreground line-clamp-2 text-pretty">
          {ending.description?.trim() || "No message"}
        </p>
        {ending.buttonLabel ? (
          <NodeRow label="Button" value={ending.buttonLabel} />
        ) : null}
        {model.stats ? (
          <NodeSection title="So far">
            <NodeRow
              label="Finished here"
              value={model.stats.byEnding.get(ending.id) ?? 0}
            />
          </NodeSection>
        ) : null}
      </NodeCard>
    </div>
  );
}
