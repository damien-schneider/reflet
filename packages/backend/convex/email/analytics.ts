import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";

const ANALYTICS_ACTION = "view email analytics";

const MILLISECONDS_PER_DAY = 86_400_000;
const DEFAULT_DAYS = 30;
/** Rates over the newest emails when a workspace sent more than one query reads. */
const MAX_EMAILS_READ = 8000;

const recentLogs = async (
  ctx: QueryCtx,
  {
    days,
    organizationId,
  }: { days?: number; organizationId: Id<"organizations"> }
): Promise<Doc<"emailSendLog">[]> =>
  await ctx.db
    .query("emailSendLog")
    .withIndex("by_organization_sent", (q) =>
      q
        .eq("organizationId", organizationId)
        .gte(
          "sentAt",
          Date.now() - (days ?? DEFAULT_DAYS) * MILLISECONDS_PER_DAY
        )
    )
    .order("desc")
    .take(MAX_EMAILS_READ);

export const getEmailStats = query({
  args: {
    days: v.optional(v.number()),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, ANALYTICS_ACTION);

    const logs = await recentLogs(ctx, args);

    const total = logs.length;
    let delivered = 0;
    let opened = 0;
    let clicked = 0;
    let bounced = 0;
    let complained = 0;

    for (const log of logs) {
      if (log.deliveredAt) {
        delivered++;
      }
      if (log.openedAt) {
        opened++;
      }
      if (log.clickedAt) {
        clicked++;
      }
      if (log.status === "bounced") {
        bounced++;
      }
      if (log.status === "complained") {
        complained++;
      }
    }

    return {
      bounced,
      bounceRate: total > 0 ? bounced / total : 0,
      clicked,
      clickRate: delivered > 0 ? clicked / delivered : 0,
      complained,
      delivered,
      deliveryRate: total > 0 ? delivered / total : 0,
      isPartial: total === MAX_EMAILS_READ,
      opened,
      openRate: delivered > 0 ? opened / delivered : 0,
      total,
    };
  },
  returns: v.object({
    bounced: v.number(),
    bounceRate: v.number(),
    clicked: v.number(),
    clickRate: v.number(),
    complained: v.number(),
    delivered: v.number(),
    deliveryRate: v.number(),
    /** The period holds more emails than were read; these are the newest. */
    isPartial: v.boolean(),
    opened: v.number(),
    openRate: v.number(),
    total: v.number(),
  }),
});

export const getEmailStatsByType = query({
  args: {
    days: v.optional(v.number()),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, ANALYTICS_ACTION);

    const logs = await recentLogs(ctx, args);

    const byType = new Map<
      string,
      { total: number; delivered: number; opened: number; bounced: number }
    >();

    for (const log of logs) {
      const existing = byType.get(log.emailType) ?? {
        bounced: 0,
        delivered: 0,
        opened: 0,
        total: 0,
      };
      existing.total++;
      if (log.deliveredAt) {
        existing.delivered++;
      }
      if (log.openedAt) {
        existing.opened++;
      }
      if (log.status === "bounced") {
        existing.bounced++;
      }
      byType.set(log.emailType, existing);
    }

    return [...byType.entries()].map(([emailType, stats]) => ({
      emailType,
      ...stats,
    }));
  },
  returns: v.array(
    v.object({
      bounced: v.number(),
      delivered: v.number(),
      emailType: v.string(),
      opened: v.number(),
      total: v.number(),
    })
  ),
});

export const getRecentEmails = query({
  args: {
    limit: v.optional(v.number()),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, ANALYTICS_ACTION);

    const limit = Math.min(args.limit ?? 50, 100);

    const logs = await ctx.db
      .query("emailSendLog")
      .withIndex("by_organization_sent", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .take(limit);

    return logs.map((log) => ({
      _id: log._id,
      bouncedAt: log.bouncedAt,
      deliveredAt: log.deliveredAt,
      emailType: log.emailType,
      openedAt: log.openedAt,
      sentAt: log.sentAt,
      status: log.status,
      subject: log.subject,
      to: log.to,
    }));
  },
  returns: v.array(
    v.object({
      _id: v.id("emailSendLog"),
      bouncedAt: v.optional(v.number()),
      deliveredAt: v.optional(v.number()),
      emailType: v.string(),
      openedAt: v.optional(v.number()),
      sentAt: v.number(),
      status: v.string(),
      subject: v.string(),
      to: v.string(),
    })
  ),
});
