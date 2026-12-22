import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import { countActiveFeedback } from "../billing/queries";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_URL_LENGTH,
} from "../shared/constants";
import { validateInputLength } from "../shared/validators";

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

export const enforceFeedbackLimit = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<void> => {
  const limit = PLAN_LIMITS[await getOrgTier(ctx, organizationId)].maxFeedback;
  const activeCount = await countActiveFeedback(ctx, organizationId, limit);
  if (activeCount >= limit) {
    throw new ConvexError(
      `This workspace has reached its limit of ${limit} requests.`
    );
  }
};
