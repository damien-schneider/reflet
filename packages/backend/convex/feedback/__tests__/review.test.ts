/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import schema from "../../schema";
import { applyRecordedTriage, seedFeedback } from "../../test.fixtures";
import { modules } from "../../test.helpers";
import { collectPendingReview } from "../review";
import { requestDoc, setupWorkspace } from "./workspace.fixtures";

const seedOrganization = async () => {
  const t = convexTest(schema, modules);
  const organizationId = await t.run(
    async (ctx) =>
      await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: true,
        name: "Test Org",
        slug: "test-org",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      })
  );

  return { organizationId, t };
};

describe("Feedback review queue", () => {
  test("triage publishes a clean submission and holds a junk one for review", async () => {
    const { organizationId, t } = await seedOrganization();
    const submit = (title: string) =>
      t.run(
        async (ctx) =>
          await ctx.db.insert("feedback", {
            commentCount: 0,
            createdAt: Date.now(),
            description: title,
            isApproved: false,
            isPinned: false,
            organizationId,
            status: "open",
            title,
            updatedAt: Date.now(),
            voteCount: 0,
          })
      );
    const junkId = await submit("buy cheap watches");
    const cleanId = await submit("Export button does nothing");

    await applyRecordedTriage(t, { feedbackId: junkId, junk: 0.99 });
    await applyRecordedTriage(t, { feedbackId: cleanId, junk: 0.01 });

    const board = await t.query(api.feedback.list.listByOrganization, {
      organizationId,
    });
    expect(board.map((item) => item._id)).toEqual([cleanId]);
    const queued = await t.run(
      async (ctx) => await collectPendingReview(ctx, organizationId)
    );
    expect(queued.map((item) => item._id)).toEqual([junkId]);
  });

  test("says how many replies go public with a request", async () => {
    const { organizationId, t } = await seedOrganization();
    await t.run((ctx) =>
      seedFeedback(ctx, organizationId, {
        commentCount: 2,
        isApproved: false,
        noteCount: 1,
      })
    );

    const [queued] = await t.run((ctx) =>
      collectPendingReview(ctx, organizationId)
    );
    expect(queued?.commentCount).toBe(2);
  });

  test("pending review is not readable by anonymous visitors", async () => {
    const { organizationId, t } = await seedOrganization();

    await expect(
      t.query(api.feedback.review.listPendingReview, { organizationId })
    ).rejects.toThrow();
  });
});

describe("approving everything that waits", () => {
  const setup = async () => {
    const workspace = await setupWorkspace();
    const waits = () =>
      workspace.t.run((ctx) =>
        seedFeedback(ctx, workspace.organizationId, { isApproved: false })
      );
    const approve = (feedbackId: Id<"feedback">) =>
      workspace.admin.mutation(api.feedback.publication.approveWaiting, {
        feedbackId,
      });
    return { ...workspace, approve, waits };
  };

  test("approves the one it names and says so", async () => {
    const { admin, approve, organizationId, waits } = await setup();
    const [shown, newer] = [await waits(), await waits()];
    expect(await approve(shown)).toBe(true);
    const { items } = await admin.query(api.feedback.review.listPendingReview, {
      organizationId,
    });
    expect(items.map((item) => item._id)).toEqual([newer]);
  });

  test("skips one that a teammate kept private meanwhile", async () => {
    const { admin, approve, t, waits } = await setup();
    const feedbackId = await waits();
    await admin.mutation(api.feedback.publication.setState, {
      feedbackId,
      state: "internal",
    });
    expect(await approve(feedbackId)).toBe(false);
    expect(await requestDoc(t, feedbackId)).toMatchObject({
      isApproved: false,
      isInternal: true,
    });
  });

  test("skips one that was rejected or merged meanwhile", async () => {
    const { admin, approve, t, waits } = await setup();
    const [rejected, merged] = [await waits(), await waits()];
    await admin.mutation(api.feedback.publication.setState, {
      feedbackId: rejected,
      state: "rejected",
    });
    await t.run((ctx) => ctx.db.patch(merged, { isMerged: true }));
    for (const feedbackId of [rejected, merged]) {
      expect(await approve(feedbackId)).toBe(false);
      const { isApproved } = await requestDoc(t, feedbackId);
      expect(isApproved).toBe(false);
    }
  });

  test("is for admins only", async () => {
    const { member, t, waits } = await setup();
    const feedbackId = await waits();
    await expect(
      member.mutation(api.feedback.publication.approveWaiting, { feedbackId })
    ).rejects.toThrow("Only admins can decide who sees a request");
    const { isApproved } = await requestDoc(t, feedbackId);
    expect(isApproved).toBe(false);
  });
});
