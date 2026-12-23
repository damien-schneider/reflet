import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import type { Asker } from "../changelog/announcements/reachability";
import { reachAsker } from "../changelog/announcements/reachability";
import { resolveCustomerDelivery } from "../support/email/delivery_policy";
import type { PersonIdentity } from "./identity";

const releaseReach = v.union(
  /** The workspace is private and they are not on its team. */
  v.literal("cannot_open"),
  v.literal("emailed"),
  v.literal("no_verified_email"),
  v.literal("not_on_plan"),
  v.literal("turned_off")
);

const replyReach = v.union(
  /** The whole reply arrives by email. */
  v.literal("full"),
  /** An email says that a reply is waiting. */
  v.literal("notice"),
  v.literal("no_email"),
  v.literal("paused"),
  v.literal("suppressed"),
  v.literal("unverified_contact")
);

export const personReach = v.object({
  /** When a release ships something they asked for, voted for or follow. */
  releases: v.object({ byEmail: v.boolean(), reason: releaseReach }),
  /** Null without a conversation, and for members. */
  replies: v.union(
    v.object({ byEmail: v.boolean(), reason: replyReach }),
    v.null()
  ),
});

type PersonReach = Infer<typeof personReach>;

const releaseReachOf = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  identity: PersonIdentity
): Promise<Infer<typeof releaseReach>> => {
  if (!PLAN_LIMITS[await getOrgTier(ctx, organizationId)].releaseEmails) {
    return "not_on_plan";
  }
  const organization = await ctx.db.get(organizationId);
  const { account, externalUser } = identity;
  const askers: Asker[] = [
    ...(account ? [{ userId: account._id }] : []),
    ...(externalUser ? [{ externalUserId: externalUser._id }] : []),
  ];
  const reaches = organization
    ? await Promise.all(
        askers.map((asker) => reachAsker(ctx, organization, asker))
      )
    : [];
  if (reaches.some((reach) => reach && "email" in reach)) {
    return "emailed";
  }
  const reasons = reaches.flatMap((reach) =>
    reach && "unreachable" in reach ? [reach.unreachable] : []
  );
  if (reasons.includes("turned_off")) {
    return "turned_off";
  }
  const isOutside =
    reasons.length > 0 && reasons.every((reason) => reason === "cannot_open");
  return isOutside ? "cannot_open" : "no_verified_email";
};

const replyReachOf = async (
  ctx: QueryCtx,
  conversation: Doc<"supportConversations">
): Promise<PersonReach["replies"]> => {
  const delivery = await resolveCustomerDelivery(ctx, conversation);
  return delivery.kind === "none"
    ? { byEmail: false, reason: delivery.reason }
    : { byEmail: true, reason: delivery.kind };
};

export const loadReach = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  person: {
    conversation?: Doc<"supportConversations">;
    identity: PersonIdentity;
  }
): Promise<PersonReach> => {
  const reason = await releaseReachOf(ctx, organizationId, person.identity);
  return {
    releases: { byEmail: reason === "emailed", reason },
    replies: person.conversation
      ? await replyReachOf(ctx, person.conversation)
      : null,
  };
};
