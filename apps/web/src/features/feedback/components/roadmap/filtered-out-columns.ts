import { isFinishedStatus } from "@reflet/backend/convex/feedback/status_utils";
import type { RoadmapStatus } from "./roadmap-types";

/**
 * Roadmap columns whose feedback the active filters remove, mirroring
 * `listByOrganization`: an explicit status filter keeps only those columns,
 * otherwise "hide completed" removes the completed and closed ones.
 */
export function filteredOutStatusIds(
  statuses: RoadmapStatus[],
  filters: { hideCompleted: boolean; selectedStatusIds: string[] }
): ReadonlySet<string> {
  const { hideCompleted, selectedStatusIds } = filters;
  const selected = new Set<string>(selectedStatusIds);
  return new Set(
    statuses
      .filter((status) =>
        selected.size > 0
          ? !selected.has(status._id)
          : hideCompleted && isFinishedStatus(status.semanticStatus)
      )
      .map((status) => String(status._id))
  );
}
