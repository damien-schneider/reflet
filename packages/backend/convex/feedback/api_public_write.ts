import type { ObjectType } from "convex/values";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { apiError } from "../shared/api_errors";
import {
  MAX_COMMENT_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
} from "../shared/constants";
import { validateInputLength } from "../shared/validators";
import { scheduleAfterCreate } from "./after_create";
import { reportWords } from "./creation/contact_email";
import { isFeedbackPubliclyVisible } from "./public_projection";
import { statusFieldsFor } from "./status_target";
import { enforceFeedbackLimit, refusalForOutsider } from "./submission_limits";
import { feedbackContextValidator } from "./tableFields";
import { postComment } from "./thread/post_comment";
import { follow, unfollow } from "./voting/follows";
import { toggleVote } from "./voting/toggle_vote";
import { startingVotes } from "./voting/vote_counts";

const feedbackActorArgs = {
  externalUserId: v.id("externalUsers"),
  feedbackId: v.id("feedback"),
  hasPrivateAccess: v.boolean(),
  organizationId: v.id("organizations"),
};

async function requireActionableFeedback(
  ctx: MutationCtx,
  args: {
    feedbackId: Id<"feedback">;
    hasPrivateAccess: boolean;
    organizationId: Id<"organizations">;
  }
): Promise<Doc<"feedback">> {
  const feedback = await ctx.db.get(args.feedbackId);
  const visible =
    feedback?.organizationId === args.organizationId &&
    (args.hasPrivateAccess ||
      isFeedbackPubliclyVisible(
        await ctx.db.get(args.organizationId),
        feedback
      ));
  if (!(feedback && visible)) {
    throw new ConvexError("Feedback not found");
  }
  return feedback;
}

const createFeedbackArgs = {
  authorId: v.optional(v.string()),
  contactEmail: v.optional(v.string()),
  context: v.optional(feedbackContextValidator),
  description: v.string(),
  externalUserId: v.optional(v.id("externalUsers")),
  isInternal: v.optional(v.boolean()),
  organizationId: v.id("organizations"),
  source: v.optional(v.union(v.literal("api"), v.literal("widget"))),
  tagId: v.optional(v.id("tags")),
  title: v.string(),
};

async function followAsExternalAuthor(
  ctx: MutationCtx,
  options: { externalUserId: Id<"externalUsers">; feedbackId: Id<"feedback"> }
): Promise<void> {
  const createdAt = Date.now();
  await ctx.db.insert("feedbackVotes", {
    createdAt,
    externalUserId: options.externalUserId,
    feedbackId: options.feedbackId,
    voteType: "upvote",
  });
  await ctx.db.insert("feedbackSubscriptions", {
    createdAt,
    externalUserId: options.externalUserId,
    feedbackId: options.feedbackId,
  });
}

async function applyCreationTag(
  ctx: MutationCtx,
  options: {
    feedbackId: Id<"feedback">;
    organizationId: Id<"organizations">;
    tagId: Id<"tags">;
  }
): Promise<void> {
  const tag = await ctx.db.get(options.tagId);
  if (tag?.organizationId !== options.organizationId) {
    throw new ConvexError("Category does not belong to this workspace");
  }
  await ctx.db.insert("feedbackTags", {
    appliedByAi: false,
    feedbackId: options.feedbackId,
    tagId: options.tagId,
  });
}

async function applyAuthorAndTag(
  ctx: MutationCtx,
  options: {
    args: Pick<
      ObjectType<typeof createFeedbackArgs>,
      "externalUserId" | "organizationId" | "tagId"
    >;
    feedbackId: Id<"feedback">;
  }
): Promise<void> {
  const { args, feedbackId } = options;
  if (args.externalUserId) {
    await followAsExternalAuthor(ctx, {
      externalUserId: args.externalUserId,
      feedbackId,
    });
  }
  if (args.tagId) {
    await applyCreationTag(ctx, {
      feedbackId,
      organizationId: args.organizationId,
      tagId: args.tagId,
    });
  }
}

async function defaultStatusOf(
  ctx: MutationCtx,
  organizationId: Id<"organizations">
) {
  const org = await ctx.db.get(organizationId);
  if (!org) {
    throw apiError("not_found", "Workspace not found");
  }
  return org.feedbackSettings?.defaultStatus ?? "open";
}

export async function insertOrganizationFeedback(
  ctx: MutationCtx,
  args: ObjectType<typeof createFeedbackArgs> & {
    sessionProposalId?: Id<"sessionProposals">;
  }
): Promise<{ feedbackId: Id<"feedback">; isApproved: boolean }> {
  validateInputLength(args.title, MAX_TITLE_LENGTH, "Title");
  validateInputLength(args.description, MAX_DESCRIPTION_LENGTH, "Description");

  const defaultStatus = await defaultStatusOf(ctx, args.organizationId);

  const isInternal = args.isInternal === true;
  const isApproved = false;
  const now = Date.now();

  const feedbackId = await ctx.db.insert("feedback", {
    authorId: args.authorId,
    commentCount: 0,
    contactEmail: args.contactEmail,
    context: args.context,
    createdAt: now,
    description: args.description,
    externalUserId: args.externalUserId,
    isApproved,
    isInternal: isInternal || undefined,
    isPinned: false,
    organizationId: args.organizationId,
    sessionProposalId: args.sessionProposalId,
    source: args.source ?? "api",
    ...(await statusFieldsFor(ctx, {
      organizationId: args.organizationId,
      status: defaultStatus,
    })),
    title: args.title,
    updatedAt: now,
    ...startingVotes(args.externalUserId ? 1 : 0),
  });

  await applyAuthorAndTag(ctx, { args, feedbackId });

  await scheduleAfterCreate(ctx, feedbackId, {
    aiEnrichment: false,
    autoTagging: true,
  });

  return { feedbackId, isApproved };
}

export const createFeedbackByOrganization = internalMutation({
  args: {
    ...createFeedbackArgs,
    /** The team’s own secret key, which has a limit of its own. */
    hasPrivateAccess: v.boolean(),
    /** The author, when the server of the customer vouched for them. */
    signedUserId: v.optional(v.id("externalUsers")),
  },
  handler: async (ctx, { hasPrivateAccess, signedUserId, ...args }) => {
    const { organizationId } = args;
    const refusal = hasPrivateAccess
      ? null
      : await refusalForOutsider(ctx, organizationId, signedUserId);
    if (refusal) {
      throw apiError("too_many_requests", refusal);
    }
    await enforceFeedbackLimit(
      ctx,
      organizationId,
      hasPrivateAccess ? "team" : "outsider"
    );
    return await insertOrganizationFeedback(ctx, {
      ...args,
      ...reportWords(args),
    });
  },
  returns: v.object({ feedbackId: v.id("feedback"), isApproved: v.boolean() }),
});

export const voteFeedbackByOrganization = internalMutation({
  args: {
    ...feedbackActorArgs,
    voteType: v.optional(v.union(v.literal("upvote"), v.literal("downvote"))),
  },
  handler: async (ctx, args) => {
    const feedback = await requireActionableFeedback(ctx, args);
    return await toggleVote(ctx, feedback, {
      voter: { externalUserId: args.externalUserId },
      voteType: args.voteType ?? "upvote",
    });
  },
  returns: v.object({ voteCount: v.number(), voted: v.boolean() }),
});

export const addCommentByOrganization = internalMutation({
  args: {
    ...feedbackActorArgs,
    body: v.string(),
    parentId: v.optional(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const { body, externalUserId, parentId } = args;

    validateInputLength(body, MAX_COMMENT_LENGTH, "Comment");

    const feedback = await requireActionableFeedback(ctx, args);

    const id = await postComment(ctx, feedback, {
      draft: { body, externalUserId, isOfficial: false, parentId },
      isMember: false,
    });
    return { id };
  },
  returns: v.object({ id: v.id("comments") }),
});

export const subscribeFeedbackByOrganization = internalMutation({
  args: feedbackActorArgs,
  handler: async (ctx, args) => {
    await requireActionableFeedback(ctx, args);
    const isNew = await follow(ctx, args.feedbackId, {
      externalUserId: args.externalUserId,
    });
    return { alreadySubscribed: !isNew, subscribed: true };
  },
  returns: v.object({
    alreadySubscribed: v.boolean(),
    subscribed: v.boolean(),
  }),
});

export const unsubscribeFeedbackByOrganization = internalMutation({
  args: feedbackActorArgs,
  handler: async (ctx, args) => {
    await requireActionableFeedback(ctx, args);
    const unsubscribed = await unfollow(ctx, args.feedbackId, {
      externalUserId: args.externalUserId,
    });
    return { unsubscribed };
  },
  returns: v.object({ unsubscribed: v.boolean() }),
});
