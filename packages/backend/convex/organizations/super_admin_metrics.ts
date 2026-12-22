import { v } from "convex/values";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { assertSuperAdmin } from "../shared/access";
import { nonUserActorName } from "../shared/actors";
import { feedbackStatus, subscriptionStatus } from "../shared/validators";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The UTC calendar day, as YYYY-MM-DD. */
const dayKey = (timestamp: number): string =>
  new Date(timestamp).toISOString().slice(0, 10);

/** Today and the days before it, oldest first. */
const lastDays = (count: number, now: number): string[] =>
  Array.from({ length: count }, (_, index) =>
    dayKey(now - (count - 1 - index) * DAY_MS)
  );

/** How many rows were made on a given day. */
const perDay = (rows: { createdAt: number }[]): ((day: string) => number) => {
  const counts = new Map<string, number>();
  for (const { createdAt } of rows) {
    const day = dayKey(createdAt);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return (day) => counts.get(day) ?? 0;
};

export const getTopVotedFeedback = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await assertSuperAdmin(ctx);

    const limit = args.limit ?? 10;
    const allFeedback = await ctx.db.query("feedback").collect();
    const activeFeedback = allFeedback.filter((f) => !f.deletedAt);

    // Sort by vote count descending and take top N
    const topFeedback = activeFeedback
      .sort((a, b) => b.voteCount - a.voteCount)
      .slice(0, limit);

    // Batch fetch org names
    const orgIds = [...new Set(topFeedback.map((f) => f.organizationId))];
    const orgMap = new Map<string, string>();
    await Promise.all(
      orgIds.map(async (orgId) => {
        const org = await ctx.db.get(orgId);
        if (org) {
          orgMap.set(orgId, org.name);
        }
      })
    );

    return topFeedback.map((f) => ({
      _id: f._id,
      commentCount: f.commentCount,
      createdAt: f.createdAt,
      organizationName: orgMap.get(f.organizationId) ?? "Unknown",
      status: f.status,
      title: f.title,
      voteCount: f.voteCount,
    }));
  },
  returns: v.array(
    v.object({
      _id: v.id("feedback"),
      commentCount: v.number(),
      createdAt: v.number(),
      organizationName: v.string(),
      status: feedbackStatus,
      title: v.string(),
      voteCount: v.number(),
    })
  ),
});

export const getRecentActivity = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await assertSuperAdmin(ctx);

    const limit = args.limit ?? 20;

    // Use .order("desc") which orders by _creationTime, avoiding full table scan
    const recentActivity = await ctx.db
      .query("activityLogs")
      .order("desc")
      .take(limit);

    const orgIds = [...new Set(recentActivity.map((a) => a.organizationId))];
    const userIds = [
      ...new Set(
        recentActivity
          .map((a) => a.authorId)
          .filter((authorId) => nonUserActorName(authorId) === undefined)
      ),
    ];

    const orgMap = new Map<string, string>();
    const userMap = new Map<string, string>();

    await Promise.all([
      ...orgIds.map(async (orgId) => {
        const org = await ctx.db.get(orgId);
        if (org) {
          orgMap.set(orgId, org.name);
        }
      }),
      ...userIds.map(async (userId) => {
        const userData = await authComponent.getAnyUserById(ctx, userId);
        if (userData) {
          userMap.set(userId, userData.name ?? userData.email ?? "Unknown");
        }
      }),
    ]);

    return recentActivity.map((a) => ({
      _id: a._id,
      action: a.action,
      createdAt: a.createdAt,
      details: a.details,
      organizationName: orgMap.get(a.organizationId) ?? "Unknown",
      userName:
        nonUserActorName(a.authorId) ?? userMap.get(a.authorId) ?? "Unknown",
    }));
  },
  returns: v.array(
    v.object({
      _id: v.id("activityLogs"),
      action: v.string(),
      createdAt: v.number(),
      details: v.optional(v.string()),
      organizationName: v.string(),
      userName: v.string(),
    })
  ),
});

export const getTrends = query({
  args: { days: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await assertSuperAdmin(ctx);

    const [feedback, members, organizations, votes, comments, subscriptions] =
      await Promise.all([
        ctx.db.query("feedback").collect(),
        ctx.db.query("organizationMembers").collect(),
        ctx.db.query("organizations").collect(),
        ctx.db.query("feedbackVotes").collect(),
        ctx.db.query("comments").collect(),
        ctx.db.query("subscriptions").collect(),
      ]);
    const on = {
      comments: perDay(comments),
      feedback: perDay(feedback.filter((item) => !item.deletedAt)),
      organizations: perDay(organizations),
      subscriptions: perDay(subscriptions),
      users: perDay(members),
      votes: perDay(votes),
    };

    return lastDays(args.days ?? 30, Date.now()).map((date) => ({
      comments: on.comments(date),
      date,
      feedback: on.feedback(date),
      organizations: on.organizations(date),
      subscriptions: on.subscriptions(date),
      users: on.users(date),
      votes: on.votes(date),
    }));
  },
  returns: v.array(
    v.object({
      comments: v.number(),
      date: v.string(),
      feedback: v.number(),
      organizations: v.number(),
      subscriptions: v.number(),
      users: v.number(),
      votes: v.number(),
    })
  ),
});

export const getRevenueSummary = query({
  args: {},
  handler: async (ctx) => {
    await assertSuperAdmin(ctx);

    const organizations = await ctx.db.query("organizations").collect();

    const freeOrgs = organizations.filter((o) => o.subscriptionTier === "free");
    const proOrgs = organizations.filter((o) => o.subscriptionTier === "pro");

    // Subscription status breakdown
    const statusBreakdown = new Map<string, number>();
    for (const org of organizations) {
      const status = org.subscriptionStatus;
      statusBreakdown.set(status, (statusBreakdown.get(status) ?? 0) + 1);
    }

    return {
      freeCount: freeOrgs.length,
      proCount: proOrgs.length,
      proOrganizations: proOrgs.map((o) => ({
        _id: o._id,
        createdAt: o.createdAt,
        isPublic: o.isPublic,
        name: o.name,
        slug: o.slug,
        subscriptionStatus: o.subscriptionStatus,
      })),
      statusBreakdown: [...statusBreakdown.entries()].map(
        ([status, count]) => ({
          count,
          status,
        })
      ),
    };
  },
  returns: v.object({
    freeCount: v.number(),
    proCount: v.number(),
    proOrganizations: v.array(
      v.object({
        _id: v.id("organizations"),
        createdAt: v.number(),
        isPublic: v.boolean(),
        name: v.string(),
        slug: v.string(),
        subscriptionStatus,
      })
    ),
    statusBreakdown: v.array(
      v.object({
        count: v.number(),
        status: v.string(),
      })
    ),
  }),
});
