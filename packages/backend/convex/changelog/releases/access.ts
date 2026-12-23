import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import type { OrgAccess } from "../../shared/access";
import { requireOrgAdmin } from "../../shared/access";
import { goneError } from "../../shared/gone";

/** `action` ends the sentence "Only admins can …". */
export const requireReleaseAdmin = async (
  ctx: QueryCtx,
  releaseId: Id<"releases">,
  action: string
): Promise<OrgAccess & { release: Doc<"releases"> }> => {
  const release = await ctx.db.get(releaseId);
  if (!release) {
    throw goneError("release");
  }
  const access = await requireOrgAdmin(ctx, release.organizationId, action);
  return { ...access, release };
};
