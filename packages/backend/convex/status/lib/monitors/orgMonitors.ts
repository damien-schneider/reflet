import type { Doc, Id } from "../../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../../_generated/server";
import { goneError } from "../../../shared/gone";

/** Above every plan's monitor limit, so in practice this is all of them. */
const MAX_MONITORS_READ = 200;

export const listOrgMonitors = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"statusMonitors">[]> =>
  ctx.db
    .query("statusMonitors")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_MONITORS_READ);

/** The ids without duplicates; throws when one belongs to another workspace. */
export const parseOwnMonitorIds = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  monitorIds: Id<"statusMonitors">[]
): Promise<Id<"statusMonitors">[]> => {
  const uniqueIds = [...new Set(monitorIds)];
  for (const monitorId of uniqueIds) {
    const monitor = await ctx.db.get(monitorId);
    if (monitor?.organizationId !== organizationId) {
      throw goneError("monitor");
    }
  }
  return uniqueIds;
};
