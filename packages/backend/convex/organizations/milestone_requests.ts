import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import {
  isFeedbackPubliclyVisible,
  noteCountFor,
} from "../feedback/public_projection";
import { tagColorValidator } from "../feedback/tag_colors";
import { feedbackStatus } from "../shared/validators";
import { MAX_STAGES } from "./status_definitions";

export const MAX_REQUESTS_PER_MILESTONE = 200;

export const milestoneProgress = v.object({
  completed: v.number(),
  inProgress: v.number(),
  percentage: v.number(),
  total: v.number(),
});

export const milestoneRequest = v.object({
  _id: v.id("feedback"),
  commentCount: v.number(),
  /** Team notes, beside the replies of `commentCount`. Null for visitors. */
  noteCount: v.union(v.number(), v.null()),
  /** The workspace's own name for the stage; null when the request has none. */
  organizationStatus: v.union(
    v.object({ color: tagColorValidator, name: v.string() }),
    v.null()
  ),
  organizationStatusId: v.optional(v.id("organizationStatuses")),
  status: feedbackStatus,
  title: v.string(),
  voteCount: v.number(),
});

type MilestoneRequest = Infer<typeof milestoneRequest>;

/** Trashed and merged requests no longer count toward a milestone, for anyone. */
const isCounted = (
  org: Doc<"organizations">,
  feedback: Doc<"feedback">,
  isMember: boolean
): boolean => {
  if (
    feedback.organizationId !== org._id ||
    feedback.deletedAt ||
    feedback.isMerged
  ) {
    return false;
  }
  return isMember || isFeedbackPubliclyVisible(org, feedback);
};

export const linksOfMilestone = (
  ctx: QueryCtx,
  milestoneId: Id<"milestones">
): Promise<Doc<"milestoneFeedback">[]> =>
  ctx.db
    .query("milestoneFeedback")
    .withIndex("by_milestone", (q) => q.eq("milestoneId", milestoneId))
    .take(MAX_REQUESTS_PER_MILESTONE);

type Stages = ReadonlyMap<
  Id<"organizationStatuses">,
  Doc<"organizationStatuses">
>;

/** Read once for all the milestones of a page. */
export const stagesOf = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Stages> => {
  const stages = await ctx.db
    .query("organizationStatuses")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_STAGES);
  return new Map(stages.map((stage) => [stage._id, stage]));
};

const stageOf = (
  { organizationStatusId }: Doc<"feedback">,
  stages: Stages
): MilestoneRequest["organizationStatus"] => {
  const stage = organizationStatusId && stages.get(organizationStatusId);
  return stage ? { color: stage.color, name: stage.name } : null;
};

/** The requests of a milestone this viewer may see. */
export const requestsOfMilestone = async (
  ctx: QueryCtx,
  milestoneId: Id<"milestones">,
  viewer: { isMember: boolean; org: Doc<"organizations">; stages: Stages }
): Promise<MilestoneRequest[]> => {
  const links = await linksOfMilestone(ctx, milestoneId);
  const requests = await Promise.all(
    links.map((link) => ctx.db.get(link.feedbackId))
  );
  return requests.flatMap((request) =>
    request && isCounted(viewer.org, request, viewer.isMember)
      ? [
          {
            _id: request._id,
            commentCount: request.commentCount,
            noteCount: noteCountFor(request, viewer.isMember),
            organizationStatus: stageOf(request, viewer.stages),
            organizationStatusId: request.organizationStatusId,
            status: request.status,
            title: request.title,
            voteCount: request.voteCount,
          },
        ]
      : []
  );
};

export const progressOf = (
  requests: MilestoneRequest[]
): Infer<typeof milestoneProgress> => {
  const total = requests.length;
  const countOf = (status: MilestoneRequest["status"]): number =>
    requests.filter((request) => request.status === status).length;
  const completed = countOf("completed");
  return {
    completed,
    inProgress: countOf("in_progress"),
    percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    total,
  };
};
