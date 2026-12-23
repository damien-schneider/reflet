import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import type { Unreachable } from "../../notifications/team_alerts";
import type { AudienceReason, ReleaseRecipient } from "./audience";
import {
  AUDIENCE_START,
  addToAudience,
  createAudienceReader,
} from "./audience";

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
  const reasons = [...people.values()];
  return {
    no_verified_email: reasons.filter((why) => why === "no_verified_email")
      .length,
    turned_off: reasons.filter((why) => why === "turned_off").length,
  };
};

/** Counts addresses with the reader that sending uses, so both agree. */
export const countAudience = async (
  ctx: QueryCtx,
  request: { organizationId: Id<"organizations">; requestIds: Id<"feedback">[] }
): Promise<AudienceCount> => {
  const readPage = createAudienceReader(ctx, {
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
