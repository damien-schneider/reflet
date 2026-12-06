import { schedulePhase } from "@reflet/survey-core";
import { format } from "date-fns";
import { STATUS_COLORS, STATUS_LABELS } from "@/features/surveys/lib/constants";
import type { SurveyStatus } from "@/store/surveys";

export interface StatusDisplay {
  color: string;
  /** When the schedule, not the status, decides whether anyone sees the survey. */
  detail?: string;
  label: string;
}

interface ScheduledStatus {
  endsAt?: number;
  startsAt?: number;
  status: SurveyStatus;
}

/**
 * An active survey outside its schedule reaches nobody, so it reads as
 * Scheduled or Ended rather than Active.
 */
export const statusDisplay = (
  survey: ScheduledStatus,
  now: number
): StatusDisplay => {
  const { endsAt, startsAt, status } = survey;
  const phase = status === "active" ? schedulePhase(survey, now) : "running";
  if (phase === "upcoming" && startsAt !== undefined) {
    return {
      color: "blue",
      detail: `Opens ${format(startsAt, "PPp")}`,
      label: "Scheduled",
    };
  }
  if (phase === "ended" && endsAt !== undefined) {
    return {
      color: "gray",
      detail: `Ended ${format(endsAt, "PPp")}`,
      label: "Ended",
    };
  }
  return { color: STATUS_COLORS[status], label: STATUS_LABELS[status] };
};

export interface StatusTransition {
  isPrimary: boolean;
  label: string;
  pendingLabel: string;
  target: SurveyStatus;
}

const CLOSE: StatusTransition = {
  isPrimary: false,
  label: "Close",
  pendingLabel: "Closing…",
  target: "closed",
};

/** The status changes offered from each status, shared by the list and the detail page. */
export const STATUS_TRANSITIONS: Record<SurveyStatus, StatusTransition[]> = {
  active: [
    {
      isPrimary: false,
      label: "Pause",
      pendingLabel: "Pausing…",
      target: "paused",
    },
    CLOSE,
  ],
  closed: [
    {
      isPrimary: false,
      label: "Reopen as draft",
      pendingLabel: "Reopening…",
      target: "draft",
    },
  ],
  draft: [
    {
      isPrimary: true,
      label: "Publish",
      pendingLabel: "Publishing…",
      target: "active",
    },
  ],
  paused: [
    CLOSE,
    {
      isPrimary: true,
      label: "Resume",
      pendingLabel: "Resuming…",
      target: "active",
    },
  ],
};
