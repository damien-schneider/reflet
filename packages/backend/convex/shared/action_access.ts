import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import type { OrgAccess } from "./access";
import {
  requireAdminAccess,
  requireAuthUser,
  requireMembership,
} from "./access";

/** `requireOrgMember` for actions, which have no database handle of their own. */
export const requireOrgMemberInAction = async (
  ctx: ActionCtx,
  organizationId: Id<"organizations">
): Promise<OrgAccess> => {
  const user = await requireAuthUser(ctx);
  return requireMembership(
    user,
    await ctx.runQuery(internal.shared.access.membershipForUser, {
      organizationId,
      userId: user._id,
    })
  );
};

export const requireOrgAdminInAction = async (
  ctx: ActionCtx,
  organizationId: Id<"organizations">,
  action: string
): Promise<OrgAccess> =>
  requireAdminAccess(
    await requireOrgMemberInAction(ctx, organizationId),
    action
  );
