"use client";

import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ctrl-ui/react/ui/progress";
import { Text } from "@ctrl-ui/react/ui/typography";
import { plannedDayLabel } from "@reflet/backend/convex/shared/calendar_day";
import { useState } from "react";
import { DisclosureRow } from "@/components/list/rows/disclosure-row";
import { RowCell, RowTitle } from "@/components/list/rows/row-card";
import { VisibilityMark } from "@/components/request/visibility-mark";
import { MilestoneMenu } from "@/features/roadmap/components/milestones/milestone-menu";
import { MilestoneRequests } from "@/features/roadmap/components/milestones/milestone-requests";
import type { MilestoneActions } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import { dueText } from "@/features/roadmap/lib/milestones/milestone-time";
import { nearDayLabel } from "@/lib/moment-label";

const GRID =
  "grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_10rem_13rem_1.5rem]";

function MilestoneDate({
  completedAt,
  status,
  targetDate,
}: Pick<BoardMilestone, "completedAt" | "status" | "targetDate">) {
  if (status === "completed") {
    return (
      <Text as="span" size="label" tone="muted">
        {completedAt ? `Shipped ${nearDayLabel(completedAt)}` : "Shipped"}
      </Text>
    );
  }
  if (targetDate === undefined) {
    return (
      <Text as="span" size="label" tone="muted">
        No date yet
      </Text>
    );
  }
  const { isLate, text } = dueText(targetDate);
  return (
    <Text as="span" size="label" tone={isLate ? "warning" : "muted"}>
      {plannedDayLabel(targetDate)}, {text}
    </Text>
  );
}

function MilestoneProgress({ name, progress }: BoardMilestone) {
  const { completed, percentage, total } = progress;
  if (total === 0) {
    return (
      <Text as="span" size="label" tone="muted">
        No requests yet
      </Text>
    );
  }
  return (
    <>
      <Progress
        aria-label={`Progress of ${name}`}
        className="w-20 shrink-0"
        value={percentage}
      >
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
      <Text as="span" className="whitespace-nowrap" size="label" tone="muted">
        {completed} of {total} shipped
      </Text>
    </>
  );
}

interface MilestoneRowProps {
  actions: MilestoneActions | null;
  base: string;
  milestone: BoardMilestone;
  onEdit: (milestone: BoardMilestone) => void;
}

/** One milestone: will it make the date? Opens to its requests. */
export function MilestoneRow({
  actions,
  base,
  milestone,
  onEdit,
}: MilestoneRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { emoji, isPublic, name } = milestone;
  return (
    <DisclosureRow
      detail={
        <MilestoneRequests
          actions={actions}
          base={base}
          milestone={milestone}
        />
      }
      gridClass={GRID}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      title={
        <RowTitle
          badge={
            isPublic ? undefined : <VisibilityMark visibility="team_only" />
          }
          title={emoji ? `${emoji} ${name}` : name}
        />
      }
    >
      <RowCell className="max-md:order-2">
        <MilestoneDate {...milestone} />
      </RowCell>
      <RowCell className="gap-3 max-md:order-3">
        <MilestoneProgress {...milestone} />
      </RowCell>
      <RowCell className="justify-end max-md:order-1" isControl>
        {actions ? (
          <MilestoneMenu
            actions={actions}
            milestone={milestone}
            onEdit={onEdit}
          />
        ) : null}
      </RowCell>
    </DisclosureRow>
  );
}
