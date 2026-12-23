"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import {
  dateOfDay,
  dayOfDate,
  plannedDayLabel,
} from "@reflet/backend/convex/shared/calendar_day";
import { DayPopover } from "@/components/date/day-popover";
import {
  DetailRow,
  ValueButton,
} from "@/features/feedback/request/details/detail-row";
import type { DetailsChange } from "@/features/feedback/request/details/use-change-details";
import { dueText } from "@/features/roadmap/lib/milestones/milestone-time";

interface DueRowProps {
  deadline: number | undefined;
  isAdmin: boolean;
  /** Shipped or closed: a day that passed is not late anymore. */
  isDone: boolean;
  onChange: (change: DetailsChange) => void;
}

interface DueValueProps {
  deadline: number;
  isDone: boolean;
}

function DueValue({ deadline, isDone }: DueValueProps) {
  const { isLate, text } = dueText(deadline);
  return (
    <span suppressHydrationWarning>
      {plannedDayLabel(deadline)}
      {isDone ? null : (
        <Text as="span" size="label" tone={isLate ? "warning" : "muted"}>
          , {text}
        </Text>
      )}
    </span>
  );
}

/** The same words for a screen reader. */
const spokenDue = ({ deadline, isDone }: DueValueProps): string =>
  isDone
    ? plannedDayLabel(deadline)
    : `${plannedDayLabel(deadline)}, ${dueText(deadline).text}`;

export function DueRow({ deadline, isAdmin, isDone, onChange }: DueRowProps) {
  const value =
    deadline === undefined ? undefined : (
      <DueValue deadline={deadline} isDone={isDone} />
    );
  if (!isAdmin) {
    return <DetailRow label="Due">{value ?? "No date"}</DetailRow>;
  }
  return (
    <DetailRow label="Due">
      <DayPopover
        emptyLabel="No date"
        onPick={(day) =>
          onChange(
            day === null
              ? { clearDeadline: true }
              : { deadline: dayOfDate(day) }
          )
        }
        value={deadline === undefined ? null : dateOfDay(deadline)}
      >
        <ValueButton
          isEmpty={deadline === undefined}
          name="Due"
          valueText={
            deadline === undefined ? "No date" : spokenDue({ deadline, isDone })
          }
        >
          {value}
        </ValueButton>
      </DayPopover>
    </DetailRow>
  );
}
