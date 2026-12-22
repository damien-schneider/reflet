import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { isGloballySuppressed, normalizeEmail } from "../../email/suppression";
import { optedInEmailAddress } from "../../notifications/team_alerts";
import { nonUserActorName } from "../../shared/actors";
import { isValidEmail } from "../../shared/validators";

/** Why somebody who asked cannot be emailed. */
export type Unreachable = "no_verified_email" | "turned_off";

export type Reach = { email: string } | { unreachable: Unreachable };

export interface Asker {
  externalUserId?: Id<"externalUsers">;
  userId?: string;
}

const NO_VERIFIED_EMAIL = {
  unreachable: "no_verified_email",
} satisfies Reach;
const TURNED_OFF = { unreachable: "turned_off" } satisfies Reach;

const reachAccount = async (ctx: QueryCtx, userId: string): Promise<Reach> => {
  const email = await optedInEmailAddress(ctx, {
    preference: "emailOnFeedbackShipped",
    userId,
  });
  return email ? { email: normalizeEmail(email) } : TURNED_OFF;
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

/**
 * Whether one person who asked for something can be told it shipped. Null for
 * the API, agents and Reflet itself: there is nobody to tell.
 */
export const reachAsker = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  asker: Asker
): Promise<Reach | null> => {
  const { externalUserId, userId } = asker;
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
