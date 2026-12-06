import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { getOrgMembership } from "../shared/membership";

/**
 * Where a feedback notification takes its recipient: team members open the
 * item in the dashboard, end users open its public page, since they have no
 * dashboard to land on.
 */
export const feedbackNotificationUrl = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  recipientId: string
): Promise<string> => {
  const org = await ctx.db.get(feedback.organizationId);
  if (!org) {
    return "/dashboard";
  }
  const membership = await getOrgMembership(ctx, org._id, recipientId);
  return membership
    ? `/dashboard/${org.slug}/feedback/${feedback._id}`
    : `/${org.slug}/feedback/${feedback._id}`;
};
