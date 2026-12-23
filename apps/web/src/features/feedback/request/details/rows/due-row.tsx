"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { DayPopover } from "@/components/date/day-popover";
import {
  DetailRow,
  ValueButton,
} from "@/features/feedback/request/details/detail-row";
import type { DetailsChange } from "@/features/feedback/request/details/use-change-details";
import { dueText } from "@/features/roadmap/lib/milestones/milestone-time";
import { nearDayLabel } from "@/lib/moment-label";

interface DueRowProps {
  deadline: number | undefined;
  isAdmin: boolean;
  /** Shipped or closed: a day that passed is not late anymore. */
  isDone: boolean;
  onChange: (change: DetailsChange) => void;
}

function DueValue({ deadline, isDone }: { deadline: number; isDone: boolean }) {
  const { isLate, text } = dueText(deadline);
  return (
    <span suppressHydrationWarning>
      {nearDayLabel(deadline)}
      {isDone ? null : (
        <Text as="span" size="label" tone={isLate ? "warning" : "muted"}>
          , {text}
        </Text>
      )}
    </span>
  );
}

export function DueRow({ deadline, isAdmin, isDone, onChange }: DueRowProps) {
  const value =
    deadline === undefined ? undefined : (
      <DueValue deadline={deadline} isDone={isDone} />
    );
  if (!isAdmin) {
    return <DetailRow label="Due">{value ?? "No date"}</DetailRow>;
  }
  const text =
    deadline === undefined
      ? "No date"
      : `${nearDayLabel(deadline)}, ${dueText(deadline).text}`;
  return (
    <DetailRow label="Due">
      <DayPopover
        emptyLabel="No date"
        onPick={(day) =>
          onChange(day === null ? { clearDeadline: true } : { deadline: day })
        }
        value={deadline ?? null}
      >
        <ValueButton
          isEmpty={deadline === undefined}
          name="Due"
          valueText={text}
        >
          {value}
        </ValueButton>
      </DayPopover>
    </DetailRow>
  );
}
