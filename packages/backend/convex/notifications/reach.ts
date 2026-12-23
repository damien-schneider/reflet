import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import { countAudience } from "../changelog/announcements/audience_count";
import { isAnnounced } from "../changelog/announcements/linked_requests";
import { reachAsker } from "../changelog/announcements/reachability";
import { teamIdsOf } from "../feedback/first_answer";
import { createPersonResolver } from "../feedback/people/person";
import { isOrgMemberViewer, requireAuthUser } from "../shared/access";
import { accountToldOfMove } from "./status_change";

/** Why the author gets nothing when the request changes stage. */
const notToldOfMove = v.union(
  v.literal("cannot_open"),
  v.literal("is_mover"),
  v.literal("no_account"),
  v.literal("request_deleted")
);

/** Why the author gets no email when the request ships. */
const notEmailed = v.union(
  v.literal("cannot_open"),
  v.literal("nobody"),
  v.literal("no_verified_email"),
  v.literal("plan"),
  v.literal("team_only"),
  v.literal("turned_off")
);

const requestReach = v.object({
  author: v.object({
    name: v.union(v.string(), v.null()),
    /** Null when the author gets the email of the release that ships it. */
    whyNoReleaseEmail: v.union(notEmailed, v.null()),
    /** Null when the author gets a notification if you change the stage now. */
    whyNoStageNotification: v.union(notToldOfMove, v.null()),
  }),
  changelogSubscribers: v.number(),
  /** Voters and followers besides the author who get the release email. */
  followers: v.number(),
  /** There are more people than were counted. */
  isPartial: v.boolean(),
  /** The plan sends release emails. When false, the counts say who Pro reaches. */
  releaseEmails: v.boolean(),
  /** Voters and followers (and the author) no email can reach. */
  unreachable: v.object({
    noVerifiedEmail: v.number(),
    turnedOff: v.number(),
  }),
});

const whyAuthorIsNotEmailed = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  releaseEmails: boolean
): Promise<Infer<typeof notEmailed> | null> => {
  if (!isAnnounced(feedback)) {
    return "team_only";
  }
  const organization = await ctx.db.get(feedback.organizationId);
  const reach =
    organization &&
    (await reachAsker(ctx, organization, {
      externalUserId: feedback.externalUserId,
      userId: feedback.authorId,
    }));
  if (!reach) {
    return "nobody";
  }
  if ("unreachable" in reach) {
    return reach.unreachable;
  }
  return releaseEmails ? null : "plan";
};

/**
 * Members; null for anybody else. Who hears what about one request, decided by
 * the same rules as the senders.
 */
export const forRequest = query({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const viewer = await requireAuthUser(ctx);
    const feedback = await ctx.db.get(args.feedbackId);
    if (
      !(feedback && (await isOrgMemberViewer(ctx, feedback.organizationId)))
    ) {
      return null;
    }
    const { organizationId } = feedback;
    const { releaseEmails } =
      PLAN_LIMITS[await getOrgTier(ctx, organizationId)];
    const audience = await countAudience(ctx, {
      organizationId,
      requestIds: isAnnounced(feedback) ? [feedback._id] : [],
    });
    const people = createPersonResolver(ctx, {
      isMember: true,
      teamIds: await teamIdsOf(ctx, organizationId),
    });
    const told = await accountToldOfMove(ctx, feedback, viewer._id);
    return {
      author: {
        name: (await people.authorOf(feedback)).name,
        whyNoReleaseEmail: await whyAuthorIsNotEmailed(
          ctx,
          feedback,
          releaseEmails
        ),
        whyNoStageNotification: "why" in told ? told.why : null,
      },
      changelogSubscribers: audience.subscribers,
      followers: audience.byReason.voter + audience.byReason.follower,
      isPartial: audience.isPartial,
      releaseEmails,
      unreachable: {
        noVerifiedEmail: audience.unreachable.no_verified_email,
        turnedOff: audience.unreachable.turned_off,
      },
    };
  },
  returns: v.union(requestReach, v.null()),
});
