"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Lightning } from "@phosphor-icons/react";
import type { FlowIssue } from "@reflet/survey-core";
import type { KeyboardEvent, ReactNode } from "react";
import { IssueMark } from "@/features/surveys/components/editor/issue-mark";
import type { StepBadgeValue } from "@/features/surveys/components/path/survey-step";
import { StepBadge } from "@/features/surveys/components/path/survey-step";

interface OutlineRowProps {
  badge: StepBadgeValue | "start";
  /** Of its place on the map, so the focus finds its way back here. */
  id: string;
  isSelected: boolean;
  issues?: readonly FlowIssue[];
  label: string;
  /** Alt with an arrow key, for a step that can move. */
  onMove?: (offset: -1 | 1) => void;
  onSelect: () => void;
  /** At the end of the row, e.g. that something is not saved. */
  trail?: ReactNode;
}

const MOVE_KEYS: Record<string, -1 | 1> = { ArrowDown: 1, ArrowUp: -1 };

export function OutlineRow({
  badge,
  id,
  isSelected,
  issues = [],
  label,
  onMove,
  onSelect,
  trail,
}: OutlineRowProps) {
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const offset = MOVE_KEYS[event.key];
    if (onMove && offset && event.altKey) {
      event.preventDefault();
      onMove(offset);
    }
  };

  return (
    <button
      aria-current={isSelected ? "step" : undefined}
      aria-keyshortcuts={onMove ? "Alt+ArrowUp Alt+ArrowDown" : undefined}
      className={cn(
        "flex h-10 w-full min-w-0 items-center gap-2.5 rounded-md ps-5 pe-2.5 text-start transition-colors duration-(--duration-fast) motion-reduce:transition-none",
        isSelected ? "bg-selected" : "hover:bg-hover"
      )}
      data-step-row={id}
      onClick={onSelect}
      onKeyDown={move}
      type="button"
    >
      {badge === "start" ? (
        <span className="bg-pill flex size-6.5 shrink-0 items-center justify-center rounded-full">
          <Lightning
            aria-hidden="true"
            className="text-muted-foreground size-3.5"
          />
        </span>
      ) : (
        <StepBadge value={badge} />
      )}
      <Text as="span" className="min-w-0 flex-1 truncate" tone="foreground">
        {label}
      </Text>
      <IssueMark issues={issues} />
      {trail}
    </button>
  );
}
