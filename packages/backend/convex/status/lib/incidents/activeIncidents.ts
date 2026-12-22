import type { Infer } from "convex/values";
import type { Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import type { incidentStatus } from "../../tableFields";

const ACTIVE_INCIDENT_STATUSES: Exclude<
  Infer<typeof incidentStatus>,
  "resolved"
>[] = ["investigating", "identified", "monitoring"];

/** Per status. Automatic incidents are one per monitor, so this is never reached in practice. */
const MAX_OPEN_INCIDENTS_READ = 300;

export const listActiveIncidents = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const incidentsByStatus = await Promise.all(
    ACTIVE_INCIDENT_STATUSES.map((status) =>
      ctx.db
        .query("statusIncidents")
        .withIndex("by_org_status", (q) =>
          q.eq("organizationId", organizationId).eq("status", status)
        )
        .take(MAX_OPEN_INCIDENTS_READ)
    )
  );
  return incidentsByStatus.flat();
};
