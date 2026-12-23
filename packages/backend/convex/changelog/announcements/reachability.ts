import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { findUserIdByEmail } from "../../auth/user_by_email";
import { isGloballySuppressed, normalizeEmail } from "../../email/suppression";
import type { Reach } from "../../notifications/team_alerts";
import { reachByEmail } from "../../notifications/team_alerts";
import { nonUserActorName } from "../../shared/actors";
import { getOrgMembership } from "../../shared/membership";
import { isValidEmail } from "../../shared/validators";

export interface Asker {
  externalUserId?: Id<"externalUsers">;
  userId?: string;
}

export type AskerReach = Reach | { unreachable: "cannot_open" };

const CANNOT_OPEN = { unreachable: "cannot_open" } satisfies AskerReach;
const NO_VERIFIED_EMAIL = {
  unreachable: "no_verified_email",
} satisfies Reach;
const TURNED_OFF = { unreachable: "turned_off" } satisfies Reach;

const reachAccount = async (ctx: QueryCtx, userId: string): Promise<Reach> => {
  const reach = await reachByEmail(ctx, {
    preference: "emailOnFeedbackShipped",
    userId,
  });
  return "email" in reach ? { email: normalizeEmail(reach.email) } : reach;
};

/** Only an identity signed by the customer's app proves an address. */
const reachExternalUser = async (
  ctx: QueryCtx,
  externalUserId: Id<"externalUsers">
): Promise<Reach> => {
  const user = await ctx.db.get(externalUserId);
  const email = user?.email ? normalizeEmail(user.email) : "";
  if (user?.verified !== true || !isValidEmail(email)) {
    return NO_VERIFIED_EMAIL;
  }
  return (await isGloballySuppressed(ctx, email)) ? TURNED_OFF : { email };
};

const hasOptedOut = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  email: string
): Promise<boolean> => {
  const contact = await ctx.db
    .query("releaseEmailContacts")
    .withIndex("by_email_org", (q) =>
      q.eq("email", email).eq("organizationId", organizationId)
    )
    .first();
  return contact?.unsubscribedAt !== undefined;
};

const isTeam = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  userId: string
): Promise<boolean> =>
  (await getOrgMembership(ctx, organizationId, userId)) !== null;

export const isTeamAddress = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  email: string
): Promise<boolean> => {
  const userId = await findUserIdByEmail(ctx, email);
  return userId !== null && (await isTeam(ctx, organizationId, userId));
};

/** Only the team can open a private changelog, so only the team hears about it. */
export const mayReadChangelog = async (
  ctx: QueryCtx,
  organization: Doc<"organizations">,
  email: string
): Promise<boolean> =>
  organization.isPublic || (await isTeamAddress(ctx, organization._id, email));

/**
 * How to email somebody who asked and can open the release. Null for the API,
 * agents and Reflet itself: there is nobody to tell.
 */
export const reachReader = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  { externalUserId, userId }: Asker
): Promise<Reach | null> => {
  if (!externalUserId && (!userId || nonUserActorName(userId))) {
    return null;
  }
  if (userId?.startsWith("anonymous:")) {
    return NO_VERIFIED_EMAIL;
  }
  let reach: Reach = NO_VERIFIED_EMAIL;
  if (userId) {
    reach = await reachAccount(ctx, userId);
  } else if (externalUserId) {
    reach = await reachExternalUser(ctx, externalUserId);
  }
  return "email" in reach &&
    (await hasOptedOut(ctx, organizationId, reach.email))
    ? TURNED_OFF
    : reach;
};

/** Whether one person who asked for something can be told it shipped. */
export const reachAsker = async (
  ctx: QueryCtx,
  organization: Doc<"organizations">,
  asker: Asker
): Promise<AskerReach | null> => {
  const { _id: organizationId, isPublic } = organization;
  const reach = await reachReader(ctx, organizationId, asker);
  const canOpen =
    isPublic ||
    (asker.userId && (await isTeam(ctx, organizationId, asker.userId)));
  return reach === null || canOpen ? reach : CANNOT_OPEN;
};
