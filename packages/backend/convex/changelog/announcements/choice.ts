import { ConvexError } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import type { FeedbackStatusValue } from "../../shared/validators";
import type { Announcement } from "../tableFields";

/** What an announced publish did before each release could choose for itself. */
export const usualAnnouncement = async (
  ctx: QueryCtx,
  release: Doc<"releases">
): Promise<Announcement> => {
  const organization = await ctx.db.get(release.organizationId);
  return {
    emailSubscribers: true,
    moveRequestsTo: null,
    notifyVoters: true,
    pushToGithub:
      organization?.changelogSettings?.pushToGithubOnPublish === true,
  };
};

type Owned = Pick<Doc<"releases">, "organizationId">;

/** Refuses a stage of another workspace, or one deleted since the page loaded. */
export const requireOwnStage = async (
  ctx: QueryCtx,
  release: Owned,
  announcement: Announcement | undefined
): Promise<void> => {
  if (
    announcement?.moveRequestsTo &&
    !(await ownStage(ctx, release, announcement.moveRequestsTo))
  ) {
    throw new ConvexError("Choose a stage of this workspace");
  }
};

const ownStage = async (
  ctx: QueryCtx,
  release: Owned,
  stageId: Id<"organizationStatuses">
): Promise<Id<"organizationStatuses"> | null> => {
  const stage = await ctx.db.get(stageId);
  return stage?.organizationId === release.organizationId ? stage._id : null;
};

export type StageTarget =
  | { organizationStatusId: Id<"organizationStatuses"> }
  | { status: FeedbackStatusValue };

/** Where the linked requests go. A scheduled stage may be gone by now: then they stay. */
export const stageTargetOf = async (
  ctx: QueryCtx,
  release: Doc<"releases">,
  chosen: {
    announcement?: Announcement;
    feedbackStatus?: FeedbackStatusValue;
  }
): Promise<StageTarget | null> => {
  if (chosen.feedbackStatus) {
    return { status: chosen.feedbackStatus };
  }
  const stageId = chosen.announcement?.moveRequestsTo;
  const organizationStatusId = stageId
    ? await ownStage(ctx, release, stageId)
    : null;
  return organizationStatusId ? { organizationStatusId } : null;
};
