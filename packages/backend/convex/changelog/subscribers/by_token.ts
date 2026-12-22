import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { orgPublicBaseUrl } from "../../domains/publicUrl";
import { sameAddressSubscriptions, subscriptionsOfAddress } from "./addresses";

/** What a link opened from an email has to show. */
export const emailLinkResult = v.object({
  /** The link was used before; nothing changed this time. */
  alreadyDone: v.boolean(),
  /** Where to read the changelog. Null when the workspace is private. */
  changelogUrl: v.union(v.string(), v.null()),
  /** `requests`: emails about requests this person asked for, and the changelog. */
  list: v.union(v.literal("changelog"), v.literal("requests")),
  organizationName: v.string(),
  organizationSlug: v.string(),
});

type EmailLinkResult = Infer<typeof emailLinkResult>;

const linkResult = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  outcome: Pick<EmailLinkResult, "alreadyDone" | "list">
): Promise<EmailLinkResult | null> => {
  const organization = await ctx.db.get(organizationId);
  return organization
    ? {
        ...outcome,
        changelogUrl: organization.isPublic
          ? `${orgPublicBaseUrl(organization)}/changelog`
          : null,
        organizationName: organization.name,
        organizationSlug: organization.slug,
      }
    : null;
};

export const confirmSubscription = async (
  ctx: MutationCtx,
  token: string
): Promise<EmailLinkResult | null> => {
  const waiting = await ctx.db
    .query("changelogSubscribers")
    .withIndex("by_confirmation_token", (q) => q.eq("confirmationToken", token))
    .unique();
  if (waiting) {
    await ctx.db.patch(waiting._id, {
      confirmationToken: undefined,
      confirmedWithToken: token,
      unsubscribedAt: undefined,
    });
    return await linkResult(ctx, waiting.organizationId, {
      alreadyDone: false,
      list: "changelog",
    });
  }
  const confirmed = await ctx.db
    .query("changelogSubscribers")
    .withIndex("by_confirmed_with_token", (q) =>
      q.eq("confirmedWithToken", token)
    )
    .unique();
  return confirmed && confirmed.unsubscribedAt === undefined
    ? await linkResult(ctx, confirmed.organizationId, {
        alreadyDone: true,
        list: "changelog",
      })
    : null;
};

type SubscriberRow = Doc<"changelogSubscribers">;

/** Undoing brings back only what the same click stopped. */
const switchRows = async (
  ctx: MutationCtx,
  rows: SubscriberRow[],
  change: { from: number | undefined; to: number | undefined }
): Promise<void> => {
  for (const row of rows) {
    if (row.unsubscribedAt === change.from) {
      await ctx.db.patch(row._id, { unsubscribedAt: change.to });
    }
  }
};

const switchSubscription = async (
  ctx: MutationCtx,
  subscription: SubscriberRow,
  to: number | undefined
): Promise<EmailLinkResult | null> => {
  const from = subscription.unsubscribedAt;
  const isChanging = (from === undefined) !== (to === undefined);
  if (isChanging) {
    const rows = await sameAddressSubscriptions(ctx, subscription);
    await switchRows(ctx, rows, { from, to });
  }
  return await linkResult(ctx, subscription.organizationId, {
    alreadyDone: !isChanging,
    list: "changelog",
  });
};

const switchContact = async (
  ctx: MutationCtx,
  contact: Doc<"releaseEmailContacts">,
  to: number | undefined
): Promise<EmailLinkResult | null> => {
  const from = contact.unsubscribedAt;
  const isChanging = (from === undefined) !== (to === undefined);
  if (isChanging) {
    await ctx.db.patch(contact._id, { unsubscribedAt: to });
    const rows = await subscriptionsOfAddress(
      ctx,
      contact.organizationId,
      contact.email
    );
    await switchRows(ctx, rows, { from, to });
  }
  return await linkResult(ctx, contact.organizationId, {
    alreadyDone: !isChanging,
    list: "requests",
  });
};

/**
 * Stops or resumes the emails a token stands for. The token comes from a
 * changelog email or from an email about a request, and needs no account.
 */
const switchEmails = async (
  ctx: MutationCtx,
  token: string,
  unsubscribedAt: number | undefined
): Promise<EmailLinkResult | null> => {
  const subscription = await ctx.db
    .query("changelogSubscribers")
    .withIndex("by_unsubscribe_token", (q) => q.eq("unsubscribeToken", token))
    .unique();
  if (subscription) {
    return await switchSubscription(ctx, subscription, unsubscribedAt);
  }
  const contact = await ctx.db
    .query("releaseEmailContacts")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  return contact ? await switchContact(ctx, contact, unsubscribedAt) : null;
};

export const stopEmails = (
  ctx: MutationCtx,
  token: string
): Promise<EmailLinkResult | null> => switchEmails(ctx, token, Date.now());

export const resumeEmails = (
  ctx: MutationCtx,
  token: string
): Promise<EmailLinkResult | null> => switchEmails(ctx, token, undefined);
