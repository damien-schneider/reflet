import { schedulePhase } from "@reflet/survey-core";
import { STATUS_LABELS } from "@/features/surveys/lib/constants";
import { nearMomentLabel } from "@/lib/moment-label";
import type { SurveyStatus } from "@/store/surveys";

/** `waiting` and `over` are live surveys outside their schedule. */
export type StatusTone = "over" | "waiting" | SurveyStatus;

export interface StatusDisplay {
  label: string;
  /** What the state means for the people who would answer. */
  line: string;
  tone: StatusTone;
}

interface ScheduledStatus {
  endsAt?: number;
  startsAt?: number;
  status: SurveyStatus;
}

const STATUS_LINES: Record<SurveyStatus, string> = {
  active: "People can answer it now.",
  closed: "It takes no more answers.",
  draft: "Nobody sees it yet.",
  paused: "Nobody sees it until you resume it.",
};

/**
 * A live survey outside its schedule reaches nobody, so it reads as Scheduled
 * or Ended rather than Live.
 */
export const statusDisplay = (
  survey: ScheduledStatus,
  now: number
): StatusDisplay => {
  const { endsAt, startsAt, status } = survey;
  const phase = status === "active" ? schedulePhase(survey, now) : "running";
  if (phase === "upcoming" && startsAt !== undefined) {
    return {
      label: "Scheduled",
      line: `Opens ${nearMomentLabel(startsAt, now)}.`,
      tone: "waiting",
    };
  }
  if (phase === "ended" && endsAt !== undefined) {
    return {
      label: "Ended",
      line: `Ended ${nearMomentLabel(endsAt, now)}.`,
      tone: "over",
    };
  }
  return {
    label: STATUS_LABELS[status],
    line: STATUS_LINES[status],
    tone: status,
  };
};

export interface StatusTransition {
  label: string;
  target: SurveyStatus;
}

const CLOSE: StatusTransition = { label: "Close", target: "closed" };

/** The status changes offered from each status, in the list and on a survey's own pages. */
export const STATUS_TRANSITIONS: Record<SurveyStatus, StatusTransition[]> = {
  active: [{ label: "Pause", target: "paused" }, CLOSE],
  closed: [{ label: "Reopen as draft", target: "draft" }],
  draft: [{ label: "Publish", target: "active" }],
  paused: [{ label: "Resume", target: "active" }, CLOSE],
};

/** What a status change did, for the toast that can undo it. */
export const statusChangeMessage = (
  title: string,
  target: SurveyStatus
): string => {
  const messages: Record<SurveyStatus, string> = {
    active: `“${title}” is live`,
    closed: `“${title}” is closed`,
    draft: `“${title}” is a draft again`,
    paused: `“${title}” is paused`,
  };
  return messages[target];
};
