import {
  sortColumnsByLifecycle,
  statusGroup,
} from "@reflet/backend/convex/organizations/status_definitions";
import type { FeedbackStatusValue } from "@reflet/backend/convex/shared/validators";

/** What a stage means, whatever the workspace calls it. */
export type StageStatus = FeedbackStatusValue;

/** How many of the four segments are lit. */
export type StagePhase = 0 | 1 | 2 | 3 | 4;

export type StageGroup = ReturnType<typeof statusGroup>;

export const STAGE_PHASE_COUNT = 4;

interface StageMeaning {
  label: string;
  phase: StagePhase;
  /** What a customer reads next to the stage. True for any workspace. */
  publicWording: string;
}

const STAGE_MEANINGS: Record<StageStatus, StageMeaning> = {
  closed: {
    label: "Closed",
    phase: 0,
    publicWording: "The team decided not to go further with this.",
  },
  completed: {
    label: "Shipped",
    phase: 4,
    publicWording: "This has shipped.",
  },
  in_progress: {
    label: "In progress",
    phase: 3,
    publicWording: "The team is working on this now.",
  },
  open: {
    label: "Backlog",
    phase: 0,
    publicWording: "Received. The team hasn't decided yet.",
  },
  planned: {
    label: "Planned",
    phase: 2,
    publicWording: "The team wants to do this and hasn't started yet.",
  },
  under_review: {
    label: "In review",
    phase: 1,
    publicWording: "The team is looking into this.",
  },
};

const GROUP_LABELS: Record<StageGroup, string> = {
  closed: "Closed",
  completed: "Shipped",
  in_progress: "In progress",
  not_started: "Not started",
};

const GROUP_ORDER = [
  "not_started",
  "in_progress",
  "completed",
  "closed",
] as const satisfies readonly StageGroup[];

export const phaseOf = (status: StageStatus): StagePhase =>
  STAGE_MEANINGS[status].phase;

export const stageLabel = (status: StageStatus): string =>
  STAGE_MEANINGS[status].label;

export const stagePublicWording = (status: StageStatus): string =>
  STAGE_MEANINGS[status].publicWording;

/** One column of the workspace. A `organizationStatuses` document fits as is. */
export interface WorkspaceStage {
  _id: string;
  name: string;
  order: number;
  semanticStatus: StageStatus;
}

export const orderStages = <Stage extends WorkspaceStage>(
  stages: readonly Stage[]
): Stage[] => sortColumnsByLifecycle([...stages]);

export interface StageGrouping<Stage extends WorkspaceStage> {
  group: StageGroup;
  label: string;
  stages: Stage[];
}

export const groupStages = <Stage extends WorkspaceStage>(
  stages: readonly Stage[]
): StageGrouping<Stage>[] => {
  const ordered = orderStages(stages);
  return GROUP_ORDER.map((group) => ({
    group,
    label: GROUP_LABELS[group],
    stages: ordered.filter(
      (stage) => statusGroup(stage.semanticStatus) === group
    ),
  })).filter((grouping) => grouping.stages.length > 0);
};

export interface StageTrackSegment<Stage extends WorkspaceStage> {
  isLit: boolean;
  isPhaseStart: boolean;
  stage: Stage;
}

export interface StageTrack<Stage extends WorkspaceStage> {
  current: Stage | null;
  isClosed: boolean;
  /** The stage one step further, or where a closed request reopens. */
  next: Stage | null;
  /** 1-based, or null when the request is off the track. */
  position: number | null;
  segments: StageTrackSegment<Stage>[];
}

/** Closed stages are off the track: they never count in "3 of 5". */
export const buildStageTrack = <Stage extends WorkspaceStage>(
  stages: readonly Stage[],
  currentId: string | null | undefined
): StageTrack<Stage> => {
  const ordered = orderStages(stages);
  const track = ordered.filter((stage) => stage.semanticStatus !== "closed");
  const current = ordered.find((stage) => stage._id === currentId) ?? null;
  const index = track.findIndex((stage) => stage._id === currentId);
  return {
    current,
    isClosed: current?.semanticStatus === "closed",
    next: track[index + 1] ?? null,
    position: index < 0 ? null : index + 1,
    segments: track.map((stage, position) => {
      const previous = track[position - 1];
      return {
        isLit: position <= index,
        isPhaseStart:
          previous !== undefined &&
          statusGroup(previous.semanticStatus) !==
            statusGroup(stage.semanticStatus),
        stage,
      };
    }),
  };
};
