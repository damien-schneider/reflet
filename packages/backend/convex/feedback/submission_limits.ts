import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import { roomForRequests } from "../billing/requests/room";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_URL_LENGTH,
} from "../shared/constants";
import { validateInputLength } from "../shared/validators";
import { whoIsOverLimit } from "../shared/visitor_limits";

const MAX_ATTACHMENTS = 10;
const WEB_ADDRESS = /^https?:\/\//i;

/** The same limits for the files of a request and of a comment. */
export const validateAttachments = (attachments: string[] = []): void => {
  if (attachments.length > MAX_ATTACHMENTS) {
    throw new ConvexError(`Attach up to ${MAX_ATTACHMENTS} files.`);
  }
  for (const url of attachments) {
    validateInputLength(url, MAX_URL_LENGTH, "Attachment URL");
    if (!WEB_ADDRESS.test(url)) {
      throw new ConvexError("An attachment must be a web address.");
    }
  }
};

export const validateFeedbackSubmission = (input: {
  attachments?: string[];
  description?: string;
  title?: string;
}): void => {
  validateInputLength(input.title, MAX_TITLE_LENGTH, "Title");
  validateInputLength(input.description, MAX_DESCRIPTION_LENGTH, "Description");
  validateAttachments(input.attachments);
};

const UPGRADE = `Move some to the trash, or upgrade to Pro, which holds ${PLAN_LIMITS.pro.maxFeedback.toLocaleString("en-US")}.`;

const FULL_PLAN = {
  free: `This workspace holds the ${PLAN_LIMITS.free.maxFeedback} requests of the Free plan. ${UPGRADE}`,
  pro: `This workspace holds the ${PLAN_LIMITS.pro.maxFeedback.toLocaleString("en-US")} requests of the Pro plan. Move some to the trash to make room.`,
};

/** Refuses a new request when the plan is full. Only the team hears about plans. */
export const enforceFeedbackLimit = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  asker: "outsider" | "team"
): Promise<void> => {
  if ((await roomForRequests(ctx, organizationId)) > 0) {
    return;
  }
  throw new ConvexError(
    asker === "team"
      ? FULL_PLAN[await getOrgTier(ctx, organizationId)]
      : "This team isn’t taking new requests right now. Try again another day."
  );
};

const OUTSIDER_LIMITS = {
  free: { perOrg: "freeRequestPerOrg", perVisitor: "freeRequestPerVisitor" },
  pro: { perOrg: "proRequestPerOrg", perVisitor: "proRequestPerVisitor" },
} as const;

const TOO_MANY = {
  everybody: "This team received a lot of requests today. Try again tomorrow.",
  visitor:
    "You’ve sent a lot of requests in a short time. Try again in a few hours.",
};

/**
 * What to tell an outsider who may not send another request yet, or null.
 * `personId` is only for somebody who proved who they are.
 */
export const refusalForOutsider = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  personId: string | undefined
): Promise<string | null> => {
  const tier = await getOrgTier(ctx, organizationId);
  const over = await whoIsOverLimit(ctx, {
    ...OUTSIDER_LIMITS[tier],
    organizationId,
    personId,
  });
  return over && TOO_MANY[over];
};

/** The limits of a request that somebody outside writes on the board. */
export const enforceOutsiderLimits = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  personId: string | undefined
): Promise<void> => {
  const refusal = await refusalForOutsider(ctx, organizationId, personId);
  if (refusal) {
    throw new ConvexError(refusal);
  }
  await enforceFeedbackLimit(ctx, organizationId, "outsider");
};
