import type { api } from "@reflet/backend/convex/_generated/api";
import { compareInLane } from "@reflet/backend/convex/roadmap/lane_order";
import type { FunctionReturnType } from "convex/server";
import type { BoardFilters } from "@/features/roadmap/lib/board-filters";
import { matchesFilters } from "@/features/roadmap/lib/board-filters";
import { orderStages } from "@/lib/stage";

export type BoardRequest = FunctionReturnType<
  typeof api.feedback.list.listByOrganization
>[number];

export type BoardStage = FunctionReturnType<
  typeof api.organizations.statuses.list
>[number];

export type BoardMilestone = FunctionReturnType<
  typeof api.organizations.milestones.list
>[number];

export interface Lane {
  /** Requests of this stage that the search and the menus leave out. */
  hiddenCount: number;
  /** Top to bottom. */
  requests: BoardRequest[];
  stage: BoardStage;
}

/** One lane per stage, in the order of the lifecycle. */
export function buildLanes(
  stages: readonly BoardStage[],
  requests: readonly BoardRequest[],
  filters: BoardFilters
): Lane[] {
  const byStage = new Map<string, Lane>(
    orderStages(stages).map((stage) => [
      stage._id,
      { hiddenCount: 0, requests: [], stage },
    ])
  );
  for (const request of requests) {
    const lane = byStage.get(request.organizationStatusId ?? "");
    if (!lane) {
      continue;
    }
    if (matchesFilters(request, filters)) {
      lane.requests.push(request);
    } else {
      lane.hiddenCount += 1;
    }
  }
  const lanes = [...byStage.values()];
  for (const lane of lanes) {
    lane.requests.sort(compareInLane);
  }
  return lanes;
}
