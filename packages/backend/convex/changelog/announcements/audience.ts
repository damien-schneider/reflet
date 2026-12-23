import type { Infer } from "convex/values";
import { v } from "convex/values";

/** Why somebody is told, strongest first: they asked, or they follow the changelog. */
export const audienceReason = v.union(
  v.literal("author"),
  v.literal("voter"),
  v.literal("follower"),
  v.literal("subscriber")
);

export type AudienceReason = Infer<typeof audienceReason>;

const REASON_RANK: Record<AudienceReason, number> = {
  author: 0,
  follower: 2,
  subscriber: 3,
  voter: 1,
};

export const audienceRequestFields = {
  emailSubscribers: v.boolean(),
  organizationId: v.id("organizations"),
  /** Requests whose author, voters and followers are told. Empty for nobody. */
  requestIds: v.array(v.id("feedback")),
};

export const audienceCursor = v.object({
  after: v.number(),
  source: v.number(),
});

export const audiencePage = v.object({
  members: v.array(
    v.object({
      email: v.string(),
      reason: audienceReason,
      requestId: v.optional(v.id("feedback")),
      subscriberToken: v.optional(v.string()),
    })
  ),
  next: v.union(audienceCursor, v.null()),
  unreachable: v.array(
    v.object({
      person: v.string(),
      why: v.union(v.literal("no_verified_email"), v.literal("turned_off")),
    })
  ),
});

const audienceRequest = v.object(audienceRequestFields);

export type AudienceRequest = Infer<typeof audienceRequest>;
export type AudienceCursor = Infer<typeof audienceCursor>;
export type AudiencePage = Infer<typeof audiencePage>;
export type AudienceMember = AudiencePage["members"][number];

export const AUDIENCE_START: AudienceCursor = { after: 0, source: 0 };

export const releaseRecipient = v.object({
  email: v.string(),
  reason: audienceReason,
  requestIds: v.array(v.id("feedback")),
  subscriberToken: v.optional(v.string()),
});

export type ReleaseRecipient = Infer<typeof releaseRecipient>;

/** One recipient per address, whatever the number of ways it was reached. */
export const addToAudience = (
  audience: Map<string, ReleaseRecipient>,
  members: AudienceMember[]
): void => {
  for (const { email, reason, requestId, subscriberToken } of members) {
    const known = audience.get(email);
    const requestIds = new Set(known?.requestIds);
    if (requestId) {
      requestIds.add(requestId);
    }
    audience.set(email, {
      email,
      reason:
        known && REASON_RANK[known.reason] <= REASON_RANK[reason]
          ? known.reason
          : reason,
      requestIds: [...requestIds],
      subscriberToken: known?.subscriberToken ?? subscriberToken,
    });
  }
};
