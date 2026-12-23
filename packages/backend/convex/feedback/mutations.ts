import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { requireAuthUser } from "../shared/access";
import { goneError } from "../shared/gone";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { rateLimiter } from "../shared/rate_limits";
import { feedbackStatus } from "../shared/validators";
import { requireOurFiles } from "../uploads/public_files";
import { requireRequest } from "./access/request";
import { afterApproval } from "./after_create";
import { announcedAtOf } from "./creation/announce";
import { rewordAsOutsider } from "./creation/author_change";
import {
  assertNoTeamChoices,
  createCustomerRequest,
  createTeamRequest,
  teamChoices,
} from "./creation/create_request";
import { isFeedbackPublishable } from "./property_values";
import { changePublication } from "./publication";
import { changeFeedbackStatus } from "./status_change";
import {
  enforceFeedbackLimit,
  enforceOutsiderLimits,
  validateFeedbackSubmission,
} from "./submission_limits";

/**
 * A customer's request waits for review. A teammate's is public at once, or
 * only for the team with `isInternal`, and can be written down for a customer.
 */
export const create = mutation({
  args: {
    ...teamChoices,
    attachments: v.optional(v.array(v.string())),
    description: v.string(),
    organizationId: v.id("organizations"),
    tagId: v.optional(v.id("tags")),
    title: v.string(),
  },
  handler: async (ctx, args): Promise<Id<"feedback">> => {
    const user = await requireAuthUser(ctx);
    validateFeedbackSubmission(args);

    const { attachments, description, organizationId, tagId, title } = args;
    const organization = await ctx.db.get(organizationId);
    if (!organization) {
      throw goneError("workspace");
    }
    const author = await getOrgMembership(ctx, organizationId, user._id);
    if (!(author || organization.isPublic)) {
      throw new ConvexError(
        "This board isn’t public. Ask the team behind it for access."
      );
    }
    const choices = {
      assigneeId: args.assigneeId,
      isInternal: args.isInternal,
      needsReview: args.needsReview,
      onBehalfOf: args.onBehalfOf,
      organizationStatusId: args.organizationStatusId,
      tagIds: args.tagIds,
    };
    const draft = { attachments, description, tagId, title };
    if (author) {
      await rateLimiter.limit(ctx, "feedbackPerUser", {
        key: user._id,
        throws: true,
      });
      await enforceFeedbackLimit(ctx, organizationId, "team");
      return await createTeamRequest(ctx, organization, {
        author,
        choices,
        draft,
      });
    }
    assertNoTeamChoices(choices);
    await requireOurFiles(ctx, attachments);
    await enforceOutsiderLimits(ctx, organizationId, user._id);
    return await createCustomerRequest(ctx, organization, {
      draft,
      userId: user._id,
    });
  },
  returns: v.id("feedback"),
});

const editableFields = {
  attachments: v.optional(v.array(v.string())),
  description: v.optional(v.string()),
  isApproved: v.optional(v.boolean()),
  isPinned: v.optional(v.boolean()),
  organizationStatusId: v.optional(v.id("organizationStatuses")),
  roadmapOrder: v.optional(v.number()),
  status: v.optional(feedbackStatus),
  title: v.optional(v.string()),
};

const feedbackEdit = v.object(editableFields);

interface Edit {
  actorId: string;
  changes: Infer<typeof feedbackEdit>;
}

/** An admin changes anything, the stage and the publication included. */
async function applyAdminEdit(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  { actorId, changes }: Edit
): Promise<void> {
  const { organizationStatusId, status, ...fields } = changes;
  const now = Date.now();
  await ctx.db.patch(feedback._id, {
    ...fields,
    ...(changes.isApproved === undefined
      ? {}
      : {
          announcedAt: announcedAtOf(feedback),
          publicationRejectedAt: undefined,
          publicationReviewedAt: now,
          publicationReviewedBy: actorId,
          reviewRequestedBy: undefined,
        }),
    updatedAt: now,
  });
  await changeFeedbackStatus(ctx, feedback, {
    actorId,
    organizationStatusId,
    source: "user",
    status,
  });
  if (changes.isApproved && !feedback.isApproved) {
    await afterApproval(ctx, feedback._id);
  }
}

/** What an author may change: the words and the files, as far as given. */
function authorTextOf(
  changes: Edit["changes"]
): Pick<Edit["changes"], "attachments" | "description" | "title"> {
  const { attachments, description, title, ...adminOnly } = changes;
  if (Object.values(adminOnly).some((value) => value !== undefined)) {
    throw new ConvexError(
      "You can change the title, the text and the files. Ask an admin for the rest."
    );
  }
  return {
    ...(attachments === undefined ? {} : { attachments }),
    ...(description === undefined ? {} : { description }),
    ...(title === undefined ? {} : { title }),
  };
}

/** A member rewords their request, and it waits for review again if needed. */
async function applyMemberEdit(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  { actorId, changes }: Edit
): Promise<void> {
  await ctx.db.patch(feedback._id, {
    ...authorTextOf(changes),
    updatedAt: Date.now(),
  });

  const org = await ctx.db.get(feedback.organizationId);
  const approvalRequired = org?.feedbackSettings?.requireApproval === true;
  if (approvalRequired && isFeedbackPublishable(feedback)) {
    await changePublication(ctx, feedback, { actorId, state: "pending" });
  }
}

/**
 * Change a request: anything as an admin, its text and files as the author. An
 * author outside the team can while nobody else has voted or answered.
 */
export const update = mutation({
  args: { ...editableFields, id: v.id("feedback") },
  handler: async (ctx, { id, ...changes }) => {
    const user = await requireAuthUser(ctx);
    validateFeedbackSubmission(changes);

    const feedback = await requireRequest(ctx, id);
    const membership = await getOrgMembership(
      ctx,
      feedback.organizationId,
      user._id
    );
    const edit = { actorId: user._id, changes };
    if (isOrgAdmin(membership?.role)) {
      await applyAdminEdit(ctx, feedback, edit);
    } else if (feedback.authorId !== user._id) {
      throw new ConvexError(
        "Only its author or an admin can change this request."
      );
    } else if (membership) {
      await applyMemberEdit(ctx, feedback, edit);
    } else {
      await rewordAsOutsider(ctx, feedback, authorTextOf(changes));
    }
    return id;
  },
  returns: v.id("feedback"),
});
