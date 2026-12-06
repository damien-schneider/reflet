import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";

/**
 * Saves the dashboard's display order in one go: groups in the order given,
 * monitors in the order given within each group. Moving a monitor to another
 * group stays an edit, so every monitor must already belong to its group.
 */
export const reorderMonitors = mutation({
  args: {
    groups: v.array(
      v.object({
        groupName: v.union(v.string(), v.null()),
        monitorIds: v.array(v.id("statusMonitors")),
      })
    ),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "reorder monitors");
    for (const [groupOrder, group] of args.groups.entries()) {
      for (const [order, monitorId] of group.monitorIds.entries()) {
        const monitor = await ctx.db.get(monitorId);
        const isInGroup =
          monitor?.organizationId === args.organizationId &&
          (monitor.groupName ?? null) === group.groupName;
        if (!(monitor && isInGroup)) {
          throw new ConvexError(
            "The monitor list changed while you were reordering. Try again."
          );
        }
        await ctx.db.patch(monitorId, { groupOrder, order });
      }
    }
    return null;
  },
  returns: v.null(),
});
