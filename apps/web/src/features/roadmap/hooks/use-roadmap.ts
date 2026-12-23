"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { buildLanes } from "@/features/roadmap/lib/board";
import type { BoardFilters } from "@/features/roadmap/lib/board-filters";
import { orderStages } from "@/lib/stage";

/** Everything the board shows. `null` until the requests and stages are in. */
export function useRoadmap(
  organizationId: Id<"organizations">,
  filters: BoardFilters
) {
  const summary = useQuery(api.roadmap.summary.get, { organizationId });
  const stages = useQuery(api.organizations.statuses.list, { organizationId });
  const requests = useQuery(api.feedback.list.listByOrganization, {
    organizationId,
  });
  const milestones = useQuery(api.organizations.milestones.list, {
    organizationId,
  });

  if (!(stages && requests)) {
    return { board: null, summary };
  }
  return {
    board: {
      lanes: buildLanes(stages, requests, filters),
      milestones: milestones ?? [],
      requests,
      stages: orderStages(stages),
    },
    summary,
  };
}

export type RoadmapData = NonNullable<ReturnType<typeof useRoadmap>["board"]>;
