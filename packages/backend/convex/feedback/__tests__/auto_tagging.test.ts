/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import schema from "../../schema";
import {
  applyRecordedTriage,
  seedFeedback,
  seedOrganization,
} from "../../test.fixtures";
import { modules, setupTest } from "../../test.helpers";

describe("Auto-tagging database operations", () => {
  test("should reject untagged count for anonymous callers", async () => {
    const t = convexTest(schema, modules);

    const orgId = await t.run(
      async (ctx) =>
        await ctx.db.insert("organizations", {
          createdAt: Date.now(),
          isPublic: false,
          name: "Test Org",
          slug: "test-org",
          subscriptionStatus: "none",
          subscriptionTier: "free",
        })
    );

    await t.run(async (ctx) => {
      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "Description 1",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Feedback 1",
        updatedAt: Date.now(),
        voteCount: 0,
      });

      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "Description 2",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Feedback 2",
        updatedAt: Date.now(),
        voteCount: 0,
      });
    });

    await expect(
      t.query(api.feedback.auto_tagging.getTriageCounts, {
        organizationId: orgId,
      })
    ).rejects.toThrow("Not authenticated");
  });

  test("should apply tags to feedback with AI indicator", async () => {
    const t = convexTest(schema, modules);

    const { feedbackId, tagId } = await t.run(async (ctx) => {
      const orgId = await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Test Org",
        slug: "test-org-tags",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });

      const feedbackId = await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "Please add dark mode",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Feature Request",
        updatedAt: Date.now(),
        voteCount: 0,
      });

      const tagId = await ctx.db.insert("tags", {
        color: "blue",
        createdAt: Date.now(),
        name: "Feature",
        organizationId: orgId,
        slug: "feature",
        updatedAt: Date.now(),
      });

      return { feedbackId, orgId, tagId };
    });

    await applyRecordedTriage(t, {
      feedbackId,
      tagIds: [tagId],
    });

    const feedbackTag = await t.run(async (ctx) => {
      const allTags = await ctx.db.query("feedbackTags").collect();
      return allTags.find((t) => t.feedbackId === feedbackId);
    });

    expect(feedbackTag?.tagId).toBe(tagId);
    expect(feedbackTag?.appliedByAi).toBe(true);
  });

  test("should not duplicate tags when applying", async () => {
    const t = convexTest(schema, modules);

    const { feedbackId, tagId } = await t.run(async (ctx) => {
      const orgId = await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Test Org",
        slug: "test-org-no-dup",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });

      const feedbackId = await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "App crashes on login",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Bug Report",
        updatedAt: Date.now(),
        voteCount: 0,
      });

      const tagId = await ctx.db.insert("tags", {
        color: "red",
        createdAt: Date.now(),
        name: "Bug",
        organizationId: orgId,
        slug: "bug",
        updatedAt: Date.now(),
      });

      return { feedbackId, tagId };
    });

    await applyRecordedTriage(t, {
      feedbackId,
      tagIds: [tagId],
    });

    await applyRecordedTriage(t, {
      feedbackId,
      tagIds: [tagId],
    });

    const feedbackTags = await t.run(async (ctx) => {
      const allTags = await ctx.db.query("feedbackTags").collect();
      return allTags.filter((t) => t.feedbackId === feedbackId);
    });

    expect(feedbackTags.length).toBe(1);
  });

  test("a second triage start while the first is queued is refused", async () => {
    const admin = { _id: "user_admin", email: "admin@example.com" };
    const t = setupTest({ authUsers: [admin] });
    const orgId = await t.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx);
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId,
        role: "admin",
        userId: admin._id,
      });
      await seedFeedback(ctx, organizationId);
      await seedFeedback(ctx, organizationId, { title: "Export is slow" });
      return organizationId;
    });
    const asAdmin = t.withIdentity({
      sessionId: admin._id,
      subject: admin._id,
    });
    const start = () =>
      asAdmin.mutation(api.feedback.auto_tagging_jobs.startBulkAutoTagging, {
        organizationId: orgId,
        scope: "untriaged",
      });

    await start();
    await expect(start()).rejects.toThrow("Triage is already in progress");

    const jobs = await t.run(
      async (ctx) => await ctx.db.query("autoTaggingJobs").collect()
    );
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.status).toBe("pending");
    expect(jobs[0]?.totalItems).toBe(2);
  });

  test("should update job progress correctly", async () => {
    const t = convexTest(schema, modules);

    const { jobId } = await t.run(async (ctx) => {
      const orgId = await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Test Org",
        slug: "test-org-progress",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });

      const jobId = await ctx.db.insert("autoTaggingJobs", {
        errors: [],
        failedItems: 0,
        organizationId: orgId,
        processedItems: 0,
        startedAt: Date.now(),
        status: "pending",
        successfulItems: 0,
        totalItems: 5,
      });

      return { jobId, orgId };
    });

    await t.mutation(internal.feedback.auto_tagging_jobs.updateJobProgress, {
      failedItems: 1,
      jobId,
      processedItems: 3,
      status: "processing",
      successfulItems: 2,
    });

    const job = await t.run(async (ctx) => await ctx.db.get(jobId));

    expect(job?.status).toBe("processing");
    expect(job?.processedItems).toBe(3);
    expect(job?.successfulItems).toBe(2);
    expect(job?.failedItems).toBe(1);
  });
});

describe("Triage scope selection", () => {
  test("untriaged uses Jev completion, not legacy priority analysis", async () => {
    const t = convexTest(schema, modules);

    const { orgId, freshId, handTaggedId } = await t.run(async (ctx) => {
      const orgId = await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Test Org",
        slug: "test-org-scope",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });

      const insertFeedback = async (
        title: string,
        extra: Record<string, unknown> = {}
      ) =>
        await ctx.db.insert("feedback", {
          commentCount: 0,
          createdAt: Date.now(),
          description: "Something happened",
          isApproved: true,
          isPinned: false,
          organizationId: orgId,
          status: "open",
          title,
          updatedAt: Date.now(),
          voteCount: 0,
          ...extra,
        });

      const freshId = await insertFeedback("Fresh");
      await insertFeedback("Triaged", {
        aiUsefulnessGeneratedAt: Date.now(),
      });
      await insertFeedback("Deleted", { deletedAt: Date.now() });

      const handTaggedId = await insertFeedback("Hand tagged");
      const tagId = await ctx.db.insert("tags", {
        color: "red",
        createdAt: Date.now(),
        name: "Bug",
        organizationId: orgId,
        slug: "bug",
        updatedAt: Date.now(),
      });
      await ctx.db.insert("feedbackTags", {
        appliedByAi: false,
        feedbackId: handTaggedId,
        tagId,
      });

      return { freshId, handTaggedId, orgId };
    });

    const untriaged = await t.query(
      internal.feedback.auto_tagging.getFeedbackIdsForTriage,
      { organizationId: orgId, scope: "untriaged" }
    );
    const all = await t.query(
      internal.feedback.auto_tagging.getFeedbackIdsForTriage,
      { organizationId: orgId, scope: "all" }
    );

    expect(untriaged).toEqual([freshId, handTaggedId]);
    expect(all).toHaveLength(3);
    expect(all).toContain(freshId);
  });
});

describe("Jev triage persistence", () => {
  test("saves triage scores", async () => {
    const t = convexTest(schema, modules);
    const feedbackId = await t.run(async (ctx) => {
      const organizationId = await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Test Org",
        slug: "test-org-jev",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });
      return await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "Checkout fails on mobile",
        isApproved: true,
        isPinned: false,
        organizationId,
        status: "open",
        title: "Checkout failure",
        updatedAt: Date.now(),
        voteCount: 0,
      });
    });

    await applyRecordedTriage(t, {
      feedbackId,
      junk: 0.08,
      needsReview: 0.12,
      usefulness: 0.97,
    });

    const feedback = await t.run(async (ctx) => await ctx.db.get(feedbackId));
    expect(feedback?.aiJunk).toBe(0.08);
    expect(feedback?.aiNeedsReview).toBe(0.12);
    expect(feedback?.aiUsefulness).toBe(0.97);
    expect(feedback?.aiUsefulnessGeneratedAt).toBeTypeOf("number");
  });
});

describe("Recompute reconciliation", () => {
  test("drops AI tags the model no longer predicts but keeps manual ones", async () => {
    const t = convexTest(schema, modules);

    const { aiTagId, feedbackId, manualTagId, staleTagId } = await t.run(
      async (ctx) => {
        const orgId = await ctx.db.insert("organizations", {
          createdAt: Date.now(),
          isPublic: false,
          name: "Test Org",
          slug: "test-org-recompute",
          subscriptionStatus: "none",
          subscriptionTier: "free",
        });

        const feedbackId = await ctx.db.insert("feedback", {
          commentCount: 0,
          createdAt: Date.now(),
          description: "Invoices are missing the VAT line",
          isApproved: true,
          isPinned: false,
          organizationId: orgId,
          status: "open",
          title: "Invoices unusable",
          updatedAt: Date.now(),
          voteCount: 0,
        });

        const insertTag = async (name: string) =>
          await ctx.db.insert("tags", {
            color: "red",
            createdAt: Date.now(),
            name,
            organizationId: orgId,
            slug: name.toLowerCase(),
            updatedAt: Date.now(),
          });

        const staleTagId = await insertTag("Mobile");
        const manualTagId = await insertTag("Enterprise");
        const aiTagId = await insertTag("Billing");

        await ctx.db.insert("feedbackTags", {
          appliedByAi: true,
          feedbackId,
          tagId: staleTagId,
        });
        await ctx.db.insert("feedbackTags", {
          appliedByAi: false,
          feedbackId,
          tagId: manualTagId,
        });

        return { aiTagId, feedbackId, manualTagId, staleTagId };
      }
    );

    await applyRecordedTriage(t, {
      feedbackId,
      tagIds: [aiTagId],
    });

    const tagIds = await t.run(async (ctx) => {
      const links = await ctx.db.query("feedbackTags").collect();
      return links
        .filter((link) => link.feedbackId === feedbackId)
        .map((link) => link.tagId);
    });

    expect(tagIds).toContain(aiTagId);
    expect(tagIds).toContain(manualTagId);
    expect(tagIds).not.toContain(staleTagId);
  });
});
