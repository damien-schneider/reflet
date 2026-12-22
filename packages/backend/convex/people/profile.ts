import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import type { SupportVisitor } from "../support/visitor/visitor";
import { loadVisitor, supportVisitor } from "../support/visitor/visitor";
import type { PersonHistory } from "./activity";
import { loadHistory, personActivity, presentHistory } from "./activity";
import { appField, appFieldsOf } from "./app_fields";
import type { PersonIdentity, PersonRef } from "./identity";
import { personRef, resolvePerson } from "./identity";
import { loadReach, personReach } from "./reach";

/** How we know who this is, surest first. */
const personKind = v.union(
  /** Signed by the customer's own app. */
  v.literal("verified"),
  /** Has a Reflet account, from the portal. */
  v.literal("portal"),
  /** The app gave a name or email but did not sign it. */
  v.literal("named"),
  /** Nobody vouches for them. An `email` is only what they typed. */
  v.literal("visitor")
);

const personProfile = v.object({
  ...personActivity,
  /** From signed identities only, without anything that looks secret. */
  appFields: v.array(appField),
  email: v.optional(v.string()),
  firstSeenAt: v.optional(v.number()),
  image: v.optional(v.string()),
  isEmailConfirmed: v.boolean(),
  isTeammate: v.boolean(),
  kind: personKind,
  lastSeenAt: v.optional(v.number()),
  name: v.optional(v.string()),
  reach: personReach,
  /** Page and device of the conversation, or of their latest widget request. */
  seen: v.union(supportVisitor, v.null()),
});

type PersonProfile = Infer<typeof personProfile>;

const kindOf = ({
  account,
  externalUser,
}: PersonIdentity): PersonProfile["kind"] => {
  if (externalUser?.verified) {
    return "verified";
  }
  if (account) {
    return "portal";
  }
  return externalUser?.name || externalUser?.email ? "named" : "visitor";
};

const seenOnRequest = (
  requests: Doc<"feedback">[]
): SupportVisitor | undefined => {
  const request = requests.find((feedback) => feedback.context);
  if (!request?.context) {
    return undefined;
  }
  const { browser, language, os, referrer, timezone, url } = request.context;
  return {
    browser,
    language,
    lastSeenAt: request.createdAt,
    os,
    pageUrl: url,
    referrer,
    timeZone: timezone,
  };
};

const seenDates = (
  identity: PersonIdentity,
  history: PersonHistory,
  seen: SupportVisitor | undefined
): { firstSeenAt?: number; lastSeenAt?: number } => {
  const { externalUser } = identity;
  const dates = [
    ...(externalUser ? [externalUser.createdAt, externalUser.lastSeenAt] : []),
    ...history.requests.map((feedback) => feedback.createdAt),
    ...history.votes.map(({ vote }) => vote.createdAt),
    ...history.conversations.map((conversation) => conversation.createdAt),
    ...(seen ? [seen.lastSeenAt] : []),
  ];
  return dates.length > 0
    ? { firstSeenAt: Math.min(...dates), lastSeenAt: Math.max(...dates) }
    : {};
};

const buildProfile = async (
  ctx: QueryCtx,
  scope: { isAdmin: boolean; organizationId: Id<"organizations"> },
  person: PersonRef
): Promise<PersonProfile | null> => {
  const identity = await resolvePerson(ctx, scope, person);
  if (!identity) {
    return null;
  }
  const { organizationId } = scope;
  const { account, externalUser, guestConversation } = identity;
  const history = await loadHistory(ctx, scope, identity);
  const [latestConversation] = history.conversations;
  const conversation = guestConversation ?? latestConversation;
  const seen =
    (conversation && (await loadVisitor(ctx, conversation._id))) ??
    seenOnRequest(history.requests);
  return {
    ...(await presentHistory(ctx, scope, history)),
    ...seenDates(identity, history, seen),
    appFields: externalUser?.verified ? appFieldsOf(externalUser.metadata) : [],
    email: identity.email,
    image: externalUser?.avatar ?? account?.image ?? undefined,
    isEmailConfirmed: identity.isEmailConfirmed,
    isTeammate:
      account !== undefined &&
      (await getOrgMembership(ctx, organizationId, account._id)) !== null,
    kind: kindOf(identity),
    name: externalUser?.name ?? account?.name ?? undefined,
    reach: await loadReach(ctx, organizationId, { conversation, identity }),
    seen: seen ?? null,
  };
};

/**
 * One person as the team knows them, from whatever the screen has at hand: a
 * request, a conversation, an account or a user of the customer's app. Null for
 * people outside the workspace, for conversations a member may not read, and
 * for authors who are not people.
 */
export const get = query({
  args: { organizationId: v.id("organizations"), person: personRef },
  handler: async (ctx, args): Promise<PersonProfile | null> => {
    const { organizationId, person } = args;
    const viewer = await authComponent.safeGetAuthUser(ctx);
    const membership =
      viewer && (await getOrgMembership(ctx, organizationId, viewer._id));
    if (!membership) {
      return null;
    }
    const scope = { isAdmin: isOrgAdmin(membership.role), organizationId };
    return await buildProfile(ctx, scope, person);
  },
  returns: v.union(personProfile, v.null()),
});
