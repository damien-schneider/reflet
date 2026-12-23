import type { ObjectType } from "convex/values";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { getOrgMembership, isOrgAdmin } from "../../shared/membership";
import { scheduleAfterCreate } from "../after_create";
import { statusFieldsFor } from "../status_target";
import { follow } from "../voting/follows";
import type { Participant } from "../voting/participant";
import { startingVotes } from "../voting/vote_counts";
import { askerValidator, resolveAsker } from "./asker";

const MAX_TAGS = 20;

/** What only a teammate may decide while writing a request down. */
export const teamChoices = {
  /** Admins only. */
  assigneeId: v.optional(v.string()),
  /** Only the team sees it. */
  isInternal: v.optional(v.boolean()),
  /** Nobody outside sees it before a person approved it. */
  needsReview: v.optional(v.boolean()),
  onBehalfOf: v.optional(askerValidator),
  organizationStatusId: v.optional(v.id("organizationStatuses")),
  tagIds: v.optional(v.array(v.id("tags"))),
};

export type TeamChoices = ObjectType<typeof teamChoices>;

interface Draft {
  attachments?: string[];
  description: string;
  tagId?: Id<"tags">;
  title: string;
}

type Fields = Pick<Draft, "attachments" | "description" | "title"> &
  Partial<Doc<"feedback">> &
  Pick<Doc<"feedback">, "isApproved" | "organizationId" | "status">;

/** Stores a request that starts with the vote of the person who asked. */
async function insertRequest(
  ctx: MutationCtx,
  fields: Fields,
  asker: Participant
): Promise<Doc<"feedback">> {
  const now = Date.now();
  const feedbackId = await ctx.db.insert("feedback", {
    commentCount: 0,
    createdAt: now,
    isPinned: false,
    source: "web",
    updatedAt: now,
    ...startingVotes(1),
    ...fields,
  });
  await ctx.db.insert("feedbackVotes", {
    createdAt: now,
    feedbackId,
    voteType: "upvote",
    ...asker,
  });
  const feedback = await ctx.db.get(feedbackId);
  if (!feedback) {
    throw new Error("The new request vanished");
  }
  return feedback;
}

const defaultStageOf = (ctx: MutationCtx, organization: Doc<"organizations">) =>
  statusFieldsFor(ctx, {
    organizationId: organization._id,
    status: organization.feedbackSettings?.defaultStatus ?? "open",
  });

/** A request from the portal by somebody with an account. It waits for review. */
export async function createCustomerRequest(
  ctx: MutationCtx,
  organization: Doc<"organizations">,
  request: { draft: Draft; userId: string }
): Promise<Id<"feedback">> {
  const { draft, userId } = request;
  const { tagId, ...content } = draft;
  const feedback = await insertRequest(
    ctx,
    {
      ...content,
      ...(await defaultStageOf(ctx, organization)),
      authorId: userId,
      isApproved: false,
      organizationId: organization._id,
    },
    { userId }
  );
  const tag = tagId ? await ctx.db.get(tagId) : null;
  if (tag?.organizationId === organization._id) {
    await ctx.db.insert("feedbackTags", {
      feedbackId: feedback._id,
      tagId: tag._id,
    });
  }
  await scheduleAfterCreate(ctx, feedback._id, {
    aiEnrichment: true,
    autoTagging: true,
  });
  return feedback._id;
}

async function chosenStage(
  ctx: MutationCtx,
  organization: Doc<"organizations">,
  columnId: Id<"organizationStatuses"> | undefined
): Promise<
  Pick<
    Doc<"feedback">,
    "completedAt" | "firstAnsweredAt" | "organizationStatusId" | "status"
  >
> {
  const start = await defaultStageOf(ctx, organization);
  if (columnId === undefined || columnId === start.organizationStatusId) {
    return start;
  }
  const column = await ctx.db.get(columnId);
  if (column?.organizationId !== organization._id) {
    throw new ConvexError("This stage isn’t in this workspace");
  }
  const now = Date.now();
  return {
    completedAt: column.semanticStatus === "completed" ? now : undefined,
    // Placing it in another stage is an answer, as moving it there would be.
    firstAnsweredAt: now,
    organizationStatusId: column._id,
    status: column.semanticStatus,
  };
}

async function applyTags(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  tagIds: Id<"tags">[]
): Promise<void> {
  const chosen = new Set(tagIds);
  if (chosen.size > MAX_TAGS) {
    throw new ConvexError(`Choose up to ${MAX_TAGS} tags`);
  }
  for (const tagId of chosen) {
    const tag = await ctx.db.get(tagId);
    if (tag?.organizationId !== feedback.organizationId) {
      throw new ConvexError("This tag isn’t in this workspace");
    }
    await ctx.db.insert("feedbackTags", {
      appliedByAi: false,
      feedbackId: feedback._id,
      tagId,
    });
  }
}

async function assertAssignable(
  ctx: MutationCtx,
  author: Doc<"organizationMembers">,
  assigneeId: string
): Promise<void> {
  if (!isOrgAdmin(author.role)) {
    throw new ConvexError("Only admins can assign requests");
  }
  if (!(await getOrgMembership(ctx, author.organizationId, assigneeId))) {
    throw new ConvexError("Only a member of this workspace can own a request");
  }
}

/** Who may see it, decided by the teammate, so triage never overrides it. */
const publicationOf = (
  choices: TeamChoices,
  authorId: string
): Pick<
  Doc<"feedback">,
  | "isApproved"
  | "isInternal"
  | "publicationReviewedAt"
  | "publicationReviewedBy"
  | "reviewRequestedBy"
> =>
  choices.needsReview
    ? {
        isApproved: false,
        isInternal: choices.isInternal || undefined,
        reviewRequestedBy: authorId,
      }
    : {
        isApproved: !choices.isInternal,
        isInternal: choices.isInternal || undefined,
        publicationReviewedAt: Date.now(),
        publicationReviewedBy: authorId,
      };

/**
 * A request written down by a teammate, for the team or for a customer. The
 * customer is then the one who asked, votes and follows; the teammate is only
 * remembered as the person who added it.
 */
export async function createTeamRequest(
  ctx: MutationCtx,
  organization: Doc<"organizations">,
  request: {
    author: Doc<"organizationMembers">;
    choices: TeamChoices;
    draft: Draft;
  }
): Promise<Id<"feedback">> {
  const { author, choices } = request;
  const { tagId, ...content } = request.draft;
  const { assigneeId, onBehalfOf, organizationStatusId, tagIds = [] } = choices;
  if (assigneeId !== undefined) {
    await assertAssignable(ctx, author, assigneeId);
  }
  const externalUserId =
    onBehalfOf && (await resolveAsker(ctx, organization._id, onBehalfOf));
  const feedback = await insertRequest(
    ctx,
    {
      ...content,
      ...(await chosenStage(ctx, organization, organizationStatusId)),
      ...publicationOf(choices, author.userId),
      ...(externalUserId
        ? { addedBy: author.userId, externalUserId }
        : { authorId: author.userId }),
      assigneeId,
      organizationId: organization._id,
    },
    externalUserId ? { externalUserId } : { userId: author.userId }
  );
  if (externalUserId) {
    await follow(ctx, feedback._id, { externalUserId });
  }
  await applyTags(ctx, feedback, tagId ? [tagId, ...tagIds] : tagIds);
  await scheduleAfterCreate(ctx, feedback._id, {
    aiEnrichment: true,
    autoTagging: true,
  });
  return feedback._id;
}

/** Customers may not decide any of it, whatever their client sends. */
export function assertNoTeamChoices(choices: TeamChoices): void {
  const isAnySet = Object.values(choices).some((value) => value !== undefined);
  if (isAnySet) {
    throw new ConvexError("Only members can decide this about a request");
  }
}
