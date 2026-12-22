"use client";

import { FlowHandle, FlowNode } from "@ctrl-ui/react/ui/flow";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import { Position } from "@xyflow/react";
import type { ReactNode } from "react";
import {
  FLOW_NODE_MAX_HEIGHT,
  FLOW_NODE_WIDTH,
} from "@/features/surveys/lib/flow/map/layout";

interface NodeCardProps {
  /** Whether lines arrive at the top and leave from the bottom. */
  handles: { in: boolean; out: boolean };
  icon: Icon;
  isConnectable: boolean;
  isSelected: boolean;
  kind: string;
  /** Beside the kind, e.g. what is wrong with the step. */
  mark?: ReactNode;
  /** The one line under it: how many people got here. */
  stat: string | null;
  title: string;
}

export function NodeCard({
  handles,
  icon: KindIcon,
  isConnectable,
  isSelected,
  kind,
  mark,
  stat,
  title,
}: NodeCardProps) {
  return (
    <>
      {handles.in ? (
        <FlowHandle
          isConnectable={isConnectable}
          position={Position.Top}
          type="target"
        />
      ) : null}
      <FlowNode
        selected={isSelected}
        style={{ maxHeight: FLOW_NODE_MAX_HEIGHT, width: FLOW_NODE_WIDTH }}
      >
        <div className="flex flex-col gap-1.5 px-3.5 py-3">
          <div className="flex h-5 items-center gap-1.5">
            <KindIcon
              aria-hidden="true"
              className="text-muted-foreground size-3.5 shrink-0"
            />
            <Text
              as="p"
              className="min-w-0 flex-1 truncate"
              size="caption"
              tone="muted"
              weight="medium"
            >
              {kind}
            </Text>
            {mark}
          </div>
          <Text
            as="p"
            className="line-clamp-2 wrap-anywhere"
            tone="foreground"
            weight="medium"
          >
            {title}
          </Text>
          {stat ? (
            <Text as="p" numeric size="label" tone="muted">
              {stat}
            </Text>
          ) : null}
        </div>
      </FlowNode>
      {handles.out ? (
        <FlowHandle
          isConnectable={isConnectable}
          position={Position.Bottom}
          type="source"
        />
      ) : null}
    </>
  );
}
