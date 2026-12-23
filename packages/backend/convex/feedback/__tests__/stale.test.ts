/// <reference types="vite/client" />
import type { TestConvex } from "convex-test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import schema from "../../schema";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { modules, setupTest } from "../../test.helpers";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const runDailyJob = async (t: TestConvex<typeof schema>) => {
  await t.mutation(internal.feedback.stale.archiveStaleFeedback, {});
  await t.finishAllScheduledFunctions(vi.runAllTimers);
};

const untouched = (t: TestConvex<typeof schema>) =>
  t.run(async (ctx) => {
    const [request] = await ctx.db.query("feedback").collect();
    return request?.updatedAt === request?.createdAt;
  });

describe("feedback_stale", () => {
  test("archiveStaleFeedback closes stale items", async () => {
    const t = convexTest(schema, modules);

    const orgId = await t.run(async (ctx) => {
      const id = await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Test Org",
        slug: "test-org",
        staleFeedbackSettings: {
          action: "close",
          daysInactive: 30,
          enabled: true,
        },
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });
      return id;
    });

    // Insert old feedback (60 days ago)
    const sixtyDaysAgo = Date.now() - 60 * 86_400_000;
    await t.run(async (ctx) => {
      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: sixtyDaysAgo,
        description: "This is stale",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Old feedback",
        updatedAt: sixtyDaysAgo,
        voteCount: 0,
      });
    });

    await runDailyJob(t);

    // Verify the feedback was closed
    await t.run(async (ctx) => {
      const feedback = await ctx.db.query("feedback").collect();
      expect(feedback[0]?.status).toBe("closed");
    });
  });

  test("archiveStaleFeedback skips recent items", async () => {
    const t = convexTest(schema, modules);

    const orgId = await t.run(
      async (ctx) =>
        await ctx.db.insert("organizations", {
          createdAt: Date.now(),
          isPublic: false,
          name: "Test Org",
          slug: "test-org",
          staleFeedbackSettings: {
            action: "close",
            daysInactive: 30,
            enabled: true,
          },
          subscriptionStatus: "none",
          subscriptionTier: "free",
        })
    );

    // Insert recent feedback (1 day ago)
    const oneDayAgo = Date.now() - 86_400_000;
    await t.run(async (ctx) => {
      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: oneDayAgo,
        description: "This is fresh",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Recent feedback",
        updatedAt: oneDayAgo,
        voteCount: 0,
      });
    });

    await runDailyJob(t);

    expect(await untouched(t)).toBe(true);
  });

  test("archiveStaleFeedback skips excluded statuses", async () => {
    const t = convexTest(schema, modules);

    const orgId = await t.run(
      async (ctx) =>
        await ctx.db.insert("organizations", {
          createdAt: Date.now(),
          isPublic: false,
          name: "Test Org",
          slug: "test-org",
          staleFeedbackSettings: {
            action: "close",
            daysInactive: 30,
            enabled: true,
            excludeStatuses: ["planned", "in_progress"],
          },
          subscriptionStatus: "none",
          subscriptionTier: "free",
        })
    );

    const sixtyDaysAgo = Date.now() - 60 * 86_400_000;
    await t.run(async (ctx) => {
      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: sixtyDaysAgo,
        description: "This is planned",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "planned",
        title: "Planned feedback",
        updatedAt: sixtyDaysAgo,
        voteCount: 0,
      });
    });

    await runDailyJob(t);

    expect(await untouched(t)).toBe(true);
  });

  test("archiveStaleFeedback skips disabled orgs", async () => {
    const t = convexTest(schema, modules);

    const orgId = await t.run(
      async (ctx) =>
        await ctx.db.insert("organizations", {
          createdAt: Date.now(),
          isPublic: false,
          name: "Test Org",
          slug: "test-org",
          staleFeedbackSettings: {
            action: "close",
            daysInactive: 30,
            enabled: false,
          },
          subscriptionStatus: "none",
          subscriptionTier: "free",
        })
    );

    const sixtyDaysAgo = Date.now() - 60 * 86_400_000;
    await t.run(async (ctx) => {
      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: sixtyDaysAgo,
        description: "This is stale",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Old feedback",
        updatedAt: sixtyDaysAgo,
        voteCount: 0,
      });
    });

    await runDailyJob(t);

    expect(await untouched(t)).toBe(true);
  });

  test("the archive action moves stale feedback to the trash instead of closing it", async () => {
    const t = convexTest(schema, modules);
    const sixtyDaysAgo = Date.now() - 60 * 86_400_000;
    const feedbackId = await t.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx, {
        staleFeedbackSettings: {
          action: "archive",
          daysInactive: 30,
          enabled: true,
        },
      });
      return await seedFeedback(ctx, organizationId, {
        createdAt: sixtyDaysAgo,
        updatedAt: sixtyDaysAgo,
      });
    });

    await runDailyJob(t);

    const feedback = await t.run(async (ctx) => await ctx.db.get(feedbackId));
    expect(feedback?.deletedAt).toBeDefined();
    expect(feedback?.status).toBe("open");
  });
});

test("only admins save stale settings, and the daily job applies what they saved", async () => {
  const ADMIN = { _id: "user_admin", email: "admin@example.com" };
  const MEMBER = { _id: "user_member", email: "member@example.com" };
  const t = setupTest({ authUsers: [ADMIN, MEMBER] });
  const sixtyDaysAgo = Date.now() - 60 * 86_400_000;
  const { organizationId, plannedId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    for (const [userId, role] of [
      [ADMIN._id, "admin"],
      [MEMBER._id, "member"],
    ] as const) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: orgId,
        role,
        userId,
      });
    }
    await seedFeedback(ctx, orgId, { updatedAt: sixtyDaysAgo });
    const planned = await seedFeedback(ctx, orgId, {
      status: "planned",
      updatedAt: sixtyDaysAgo,
    });
    return { organizationId: orgId, plannedId: planned };
  });
  const asAdmin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  const asMember = t.withIdentity({
    sessionId: MEMBER._id,
    subject: MEMBER._id,
  });
  const settings = {
    action: "archive" as const,
    daysInactive: 30,
    enabled: true,
    excludeStatuses: ["planned" as const],
  };

  await expect(
    asMember.mutation(api.feedback.stale.updateSettings, {
      organizationId,
      settings,
    })
  ).rejects.toThrow();
  await expect(
    asAdmin.mutation(api.feedback.stale.updateSettings, {
      organizationId,
      settings: { ...settings, daysInactive: 0 },
    })
  ).rejects.toThrow("Days inactive must be a whole number");
  expect(
    await asMember.query(api.feedback.stale.getSettings, { organizationId })
  ).toEqual({ settings: undefined });

  await asAdmin.mutation(api.feedback.stale.updateSettings, {
    organizationId,
    settings,
  });
  expect(
    await asMember.query(api.feedback.stale.getSettings, { organizationId })
  ).toEqual({ settings });

  await runDailyJob(t);

  const trashed = await t.run(async (ctx) =>
    (await ctx.db.query("feedback").collect()).filter(
      (request) => request.deletedAt
    )
  );
  expect(trashed).toHaveLength(1);
  const planned = await t.run((ctx) => ctx.db.get(plannedId));
  expect(planned?.deletedAt).toBeUndefined();
});
