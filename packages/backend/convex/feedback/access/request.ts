import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import type { OrgAccess } from "../../shared/access";
import { requireOrgAdmin } from "../../shared/access";
import { goneError } from "../../shared/gone";
import { canViewFeedback } from "../public_projection";

export const requireRequest = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Doc<"feedback">> => {
  const feedback = await ctx.db.get(feedbackId);
  if (!feedback) {
    throw goneError("request");
  }
  return feedback;
};

/** One that is not in the trash either. */
export const requireLiveRequest = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Doc<"feedback">> => {
  const feedback = await requireRequest(ctx, feedbackId);
  if (feedback.deletedAt) {
    throw goneError("request");
  }
  return feedback;
};

/** For everybody: a request they may not see is a request that isn’t there. */
export const requireVisibleRequest = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Doc<"feedback">> => {
  const feedback = await requireLiveRequest(ctx, feedbackId);
  if (!(await canViewFeedback(ctx, feedback))) {
    throw goneError("request");
  }
  return feedback;
};

/** One in the trash too. `action` ends the sentence "Only admins can …". */
export const requireRequestAdmin = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  action: string
): Promise<OrgAccess & { feedback: Doc<"feedback"> }> => {
  const feedback = await requireRequest(ctx, feedbackId);
  const access = await requireOrgAdmin(ctx, feedback.organizationId, action);
  return { ...access, feedback };
};
