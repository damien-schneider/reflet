import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { getOrgTier } from "../../billing/org_subscription";
import { PLAN_LIMITS } from "../../billing/plan_limits";
import type { Unreachable } from "../../notifications/team_alerts";
import type { Announcement } from "../tableFields";
import type { AudienceReason, ReleaseRecipient } from "./audience";
import { AUDIENCE_START, addToAudience } from "./audience";
import { announcedRequestIds } from "./linked_requests";
import { createAudienceReader } from "./readers/audience_reader";

/** Keeps one count well inside what a single query may read. */
const MAX_COUNTED_PAGES = 7;

export interface AudienceCount {
  byReason: Record<AudienceReason, number>;
  /** People who asked and also subscribed. They get one email. */
  inBoth: number;
  isPartial: boolean;
  requesters: number;
  subscribers: number;
  total: number;
  unreachable: Record<Unreachable, number>;
}

const countUnreachable = (
  people: Map<string, Unreachable>
): Record<Unreachable, number> => {
  const countOf = (reason: Unreachable): number =>
    [...people.values()].filter((why) => why === reason).length;
  return {
    no_verified_email: countOf("no_verified_email"),
    turned_off: countOf("turned_off"),
  };
};

/** Counts addresses with the reader that sending uses, so both agree. */
export const countAudience = async (
  ctx: QueryCtx,
  request: { organizationId: Id<"organizations">; requestIds: Id<"feedback">[] }
): Promise<AudienceCount> => {
  const readPage = await createAudienceReader(ctx, {
    ...request,
    emailSubscribers: true,
  });
  const audience = new Map<string, ReleaseRecipient>();
  const unreachable = new Map<string, Unreachable>();
  let cursor: typeof AUDIENCE_START | null = AUDIENCE_START;
  for (let page = 0; cursor && page < MAX_COUNTED_PAGES; page++) {
    const { members, next, unreachable: missed } = await readPage(cursor);
    addToAudience(audience, members);
    for (const { person, why } of missed) {
      unreachable.set(person, why);
    }
    cursor = next;
  }

  const recipients = [...audience.values()];
  const countWith = (reason: AudienceReason): number =>
    recipients.filter((recipient) => recipient.reason === reason).length;
  const byReason = {
    author: countWith("author"),
    follower: countWith("follower"),
    subscriber: countWith("subscriber"),
    voter: countWith("voter"),
  };
  const subscribers = recipients.filter(
    (recipient) => recipient.subscriberToken !== undefined
  ).length;
  return {
    byReason,
    inBoth: subscribers - byReason.subscriber,
    isPartial: cursor !== null,
    requesters: recipients.length - byReason.subscriber,
    subscribers,
    total: recipients.length,
    unreachable: countUnreachable(unreachable),
  };
};

export const whyNoEmailLeaves = async (
  ctx: QueryCtx,
  release: Doc<"releases">
): Promise<"already_sent" | "plan" | null> => {
  if (release.notifiedAt !== undefined) {
    return "already_sent";
  }
  const tier = await getOrgTier(ctx, release.organizationId);
  return PLAN_LIMITS[tier].releaseEmails ? null : "plan";
};

/** How many addresses a release emails with these choices. */
export const countTold = async (
  ctx: QueryCtx,
  release: Doc<"releases">,
  { emailSubscribers, notifyVoters }: Announcement
): Promise<{ emailCount: number; isPartial: boolean }> => {
  if (
    !(emailSubscribers || notifyVoters) ||
    (await whyNoEmailLeaves(ctx, release))
  ) {
    return { emailCount: 0, isPartial: false };
  }
  const { isPartial, requesters, total } = await countAudience(ctx, {
    organizationId: release.organizationId,
    requestIds: notifyVoters ? await announcedRequestIds(ctx, release) : [],
  });
  return { emailCount: emailSubscribers ? total : requesters, isPartial };
};
