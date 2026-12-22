import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

/**
 * The requests that take up room in a plan, in ranges of one index: what is on
 * the board and what the team keeps to itself. What waits for review, was
 * refused, merged into another one or put in the trash takes none.
 */
export const countedRequests = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) =>
  [undefined, false].flatMap((isMerged) => [
    ctx.db
      .query("feedback")
      .withIndex("by_org_counted", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("deletedAt", undefined)
          .eq("isMerged", isMerged)
          .eq("isApproved", true)
      ),
    ctx.db
      .query("feedback")
      .withIndex("by_org_counted", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("deletedAt", undefined)
          .eq("isMerged", isMerged)
          .eq("isApproved", false)
          .eq("isInternal", true)
      ),
  ]);

/** Counts up to `cap`, and reads no request more than that. */
export const countRequests = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  cap: number
): Promise<number> => {
  let count = 0;
  for (const range of countedRequests(ctx, organizationId)) {
    count += (await range.take(cap - count)).length;
  }
  return count;
};
