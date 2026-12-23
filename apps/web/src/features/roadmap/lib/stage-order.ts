import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { BoardStage } from "@/features/roadmap/lib/board";
import type { StageStatus } from "@/lib/stage";
import { orderStages } from "@/lib/stage";

type StageId = Id<"organizationStatuses">;

/** From the first idea to the last word. */
export const PHASES = [
  "open",
  "under_review",
  "planned",
  "in_progress",
  "completed",
  "closed",
] as const satisfies readonly StageStatus[];

/** What a phase does, next to its name. */
export const PHASE_MEANINGS: Record<StageStatus, string> = {
  closed: "Decided against. Closes linked GitHub issues.",
  completed: "Counts as shipped. Closes linked GitHub issues.",
  in_progress: "Somebody is building it.",
  open: "Nobody has decided yet.",
  planned: "Decided, not started.",
  under_review: "The team is looking into it.",
};

export type Shift = "left" | "right";

const idsOf = (stages: readonly BoardStage[]): StageId[] =>
  orderStages(stages).map(({ _id }) => _id);

/**
 * The new order of the board, or null when the stage already is at the edge of
 * its phase. The phases always follow each other.
 */
export function shiftStage(
  stages: readonly BoardStage[],
  stageId: StageId,
  shift: Shift
): StageId[] | null {
  const ordered = orderStages(stages);
  const index = ordered.findIndex(({ _id }) => _id === stageId);
  const stage = ordered[index];
  const neighbour = ordered[index + (shift === "left" ? -1 : 1)];
  if (!(stage && neighbour?.semanticStatus === stage.semanticStatus)) {
    return null;
  }
  return ordered.map(({ _id }) => {
    if (_id === stage._id) {
      return neighbour._id;
    }
    return _id === neighbour._id ? stage._id : _id;
  });
}

/** The order that puts a stage that was just made right after another one. */
export function orderAfter(
  stages: readonly BoardStage[],
  newId: StageId,
  afterId: StageId
): StageId[] {
  return idsOf(stages)
    .filter((id) => id !== newId)
    .flatMap((id) => (id === afterId ? [id, newId] : [id]));
}

/** Where the requests of a deleted stage go unless the admin picks another. */
export function closestStage(
  stages: readonly BoardStage[],
  stageId: StageId
): BoardStage | null {
  const ordered = orderStages(stages);
  const index = ordered.findIndex(({ _id }) => _id === stageId);
  return ordered[index - 1] ?? ordered[index + 1] ?? null;
}
