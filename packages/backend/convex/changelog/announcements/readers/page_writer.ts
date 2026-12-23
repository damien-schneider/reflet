import type { Doc, Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import { isGloballySuppressed } from "../../../email/suppression";
import { participantKey } from "../../../feedback/voting/participant";
import type { Reach } from "../../../notifications/team_alerts";
import { subscriberAddress } from "../../subscribers/addresses";
import type { AudienceCursor, AudienceMember, AudiencePage } from "../audience";
import type { Asker } from "../reachability";
import { reachReader } from "../reachability";

export type AudienceReader = (cursor: AudienceCursor) => Promise<AudiencePage>;

export type AskedReason = "author" | "follower" | "voter";

export type Source =
  { reason: AskedReason; requestId: Id<"feedback"> } | { reason: "subscriber" };

export interface Candidate {
  asker?: Asker;
  subscriber?: Doc<"changelogSubscribers">;
}

/** A confirmed subscriber's address, unless it asked not to be emailed. */
const subscriberMember = async (
  ctx: QueryCtx,
  subscriber: Doc<"changelogSubscribers">
): Promise<AudienceMember | null> => {
  if (subscriber.confirmationToken ?? subscriber.unsubscribedAt) {
    return null;
  }
  const email = await subscriberAddress(ctx, subscriber);
  return email && !(await isGloballySuppressed(ctx, email))
    ? {
        email,
        reason: "subscriber",
        subscriberToken: subscriber.unsubscribeToken,
      }
    : null;
};

/** Looks each person up once, however many requests they voted on. */
const createReachLookup = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): ((person: string, asker: Asker) => Promise<Reach | null>) => {
  const known = new Map<string, Promise<Reach | null>>();
  return (person, asker) => {
    const found = known.get(person) ?? reachReader(ctx, organizationId, asker);
    known.set(person, found);
    return found;
  };
};

/** Puts one person on the page: with an address, or with why there is none. */
export const createPageWriter = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const reach = createReachLookup(ctx, organizationId);
  return async (
    page: AudiencePage,
    source: Source,
    { asker, subscriber }: Candidate
  ): Promise<void> => {
    if (subscriber) {
      const member = await subscriberMember(ctx, subscriber);
      page.members.push(...(member ? [member] : []));
      return;
    }
    const person = asker ? participantKey(asker) : undefined;
    const answer = asker && person ? await reach(person, asker) : null;
    if (!(answer && person && "requestId" in source)) {
      return;
    }
    if ("email" in answer) {
      page.members.push({ email: answer.email, ...source });
    } else {
      page.unreachable.push({ person, why: answer.unreachable });
    }
  };
};
