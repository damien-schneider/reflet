import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { StageStatus } from "@/lib/stage";
import { stageLabel } from "@/lib/stage";

export type Roadmap = FunctionReturnType<
  typeof api.feedback.portal.listRoadmap
>;

export type RoadmapIdea = Roadmap["inReview"]["items"][number];

const PHASES = [
  "planned",
  "in_progress",
  "completed",
] as const satisfies readonly StageStatus[];

export type RoadmapPhase = (typeof PHASES)[number];

export interface PhaseIdea {
  idea: RoadmapIdea;
  /** The team's own stage, where the phase alone would say too little. */
  stageName: string | null;
}

export interface PhaseLane {
  ideas: PhaseIdea[];
  label: string;
  phase: RoadmapPhase;
  /** Every stage of the team in this phase, earliest first. */
  stages: { id: string; name: string }[];
  /** Also counts the ideas that are not shown. */
  total: number;
}

type StageLane = Roadmap["lanes"][number];

const newestFirst = (a: PhaseIdea, b: PhaseIdea): number =>
  (b.idea.shippedAt ?? 0) - (a.idea.shippedAt ?? 0);

/** What is furthest along comes first; what shipped last, before that. */
const ideasOf = (phase: RoadmapPhase, lanes: StageLane[]): PhaseIdea[] => {
  const label = stageLabel(phase);
  const ideas = lanes.toReversed().flatMap(({ items, stage }) =>
    items.map((idea) => ({
      idea,
      stageName: lanes.length > 1 && stage.name !== label ? stage.name : null,
    }))
  );
  return phase === "completed" ? ideas.toSorted(newestFirst) : ideas;
};

/** A team may have ten stages. A customer reads three: planned, now, shipped. */
export const toPhases = ({ lanes }: Roadmap): PhaseLane[] =>
  PHASES.map((phase) => {
    const own = lanes.filter(({ stage }) => stage.semanticStatus === phase);
    const [only] = own;
    return {
      ideas: ideasOf(phase, own),
      label: own.length === 1 && only ? only.stage.name : stageLabel(phase),
      phase,
      stages: own.map(({ stage }) => ({ id: stage._id, name: stage.name })),
      total: own.reduce((sum, { total }) => sum + total, 0),
    };
  });

/** A phone shows one phase at a time, and opens on the one that says most. */
export const openingPhase = (lanes: readonly PhaseLane[]): RoadmapPhase =>
  (["in_progress", "planned", "completed"] as const).find((phase) =>
    lanes.some((lane) => lane.phase === phase && lane.ideas.length > 0)
  ) ?? "planned";

export const phaseIn = (value: string | null): RoadmapPhase | null =>
  PHASES.find((phase) => phase === value) ?? null;
