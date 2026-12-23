import type { Doc } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import { authComponent } from "../../../auth/auth";
import { normalizeEmail } from "../../../email/suppression";
import { isFollowing } from "../../../feedback/voting/follows";
import { votesBy } from "../../../feedback/voting/toggle_vote";
import { subscriptionsOfAccount } from "../../subscribers/addresses";
import type { AudiencePage, AudienceRequest } from "../audience";
import type { AskedReason, AudienceReader } from "./page_writer";
import { createPageWriter } from "./page_writer";

/** What one page may look up: each member, and what they did on each request. */
const LOOKUPS_PER_PAGE = 500;
const LOOKUPS_PER_MEMBER = 10;
const LOOKUPS_PER_REQUEST = 2;

const reasonsOf = async (
  ctx: QueryCtx,
  request: Doc<"feedback">,
  userId: string
): Promise<AskedReason[]> => {
  const votes = await votesBy(ctx, request._id, { userId });
  const isVoter = votes.some(({ voteType }) => voteType === "upvote");
  const isFollower = await isFollowing(ctx, request._id, { userId });
  return [
    ...(request.authorId === userId ? (["author"] as const) : []),
    ...(isVoter ? (["voter"] as const) : []),
    ...(isFollower ? (["follower"] as const) : []),
  ];
};

const subscriptionsOfMember = async (
  ctx: QueryCtx,
  { organizationId, userId }: Doc<"organizationMembers">
): Promise<Doc<"changelogSubscribers">[]> => {
  const account = await authComponent.getAnyUserById(ctx, userId);
  return account
    ? await subscriptionsOfAccount(ctx, organizationId, {
        email: normalizeEmail(account.email),
        userId,
      })
    : [];
};

/**
 * Only the team can open a private changelog, so this looks up what its members
 * did. However many people outside asked or subscribed, none of them is read.
 */
export const createTeamReader = async (
  ctx: QueryCtx,
  request: AudienceRequest
): Promise<AudienceReader> => {
  const { emailSubscribers, organizationId, requestIds } = request;
  const addCandidate = createPageWriter(ctx, organizationId);
  const found = await Promise.all(requestIds.map((id) => ctx.db.get(id)));
  const requests = found.filter((feedback) => feedback !== null);
  const lookups = LOOKUPS_PER_MEMBER + LOOKUPS_PER_REQUEST * requests.length;
  const pageSize = Math.max(1, Math.floor(LOOKUPS_PER_PAGE / lookups));

  const addMember = async (
    page: AudiencePage,
    member: Doc<"organizationMembers">
  ): Promise<void> => {
    const { userId } = member;
    for (const feedback of requests) {
      for (const reason of await reasonsOf(ctx, feedback, userId)) {
        const source = { reason, requestId: feedback._id };
        await addCandidate(page, source, { asker: { userId } });
      }
    }
    const subscriptions = emailSubscribers
      ? await subscriptionsOfMember(ctx, member)
      : [];
    for (const subscriber of subscriptions) {
      await addCandidate(page, { reason: "subscriber" }, { subscriber });
    }
  };

  return async ({ after }) => {
    const page: AudiencePage = { members: [], next: null, unreachable: [] };
    const team = await ctx.db
      .query("organizationMembers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", organizationId).gt("_creationTime", after)
      )
      .take(pageSize);
    for (const member of team) {
      await addMember(page, member);
    }
    const last = team.at(-1);
    page.next =
      last && team.length === pageSize
        ? { after: last._creationTime, source: 0 }
        : null;
    return page;
  };
};
