/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import { seedFeedback } from "../../../test.fixtures";
import { CUSTOMER, requestDoc, setupWorkspace } from "../workspace.fixtures";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const feedbackId = await t.run((ctx) =>
    seedFeedback(ctx, organizationId, {
      authorId: CUSTOMER._id,
      isApproved: false,
    })
  );
  return { ...workspace, feedbackId };
};

describe("the trash", () => {
  test("lists what was deleted last first, with who asked", async () => {
    const { admin, feedbackId, organizationId, t } = await setup();
    const older = await t.run((ctx) =>
      seedFeedback(ctx, organizationId, {
        deletedAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
      })
    );
    await admin.mutation(api.feedback.actions.remove, { id: feedbackId });

    const trash = await admin.query(api.feedback.trash.listDeleted, {
      organizationId,
    });
    expect(trash.map((row) => [row._id, row.daysRemaining])).toEqual([
      [feedbackId, 30],
      [older, 20],
    ]);
    expect(trash[0]).toMatchObject({
      author: { kind: "customer", name: CUSTOMER.name },
      publication: "pending",
    });
    expect(
      await admin.query(api.feedback.trash.getDeletedCount, { organizationId })
    ).toBe(2);
  });

  test("shows nothing to anybody but admins", async () => {
    const { admin, customer, feedbackId, member, organizationId, outsider } =
      await setup();
    await admin.mutation(api.feedback.actions.remove, { id: feedbackId });
    for (const viewer of [customer, member, outsider]) {
      expect(
        await viewer.query(api.feedback.trash.listDeleted, { organizationId })
      ).toEqual([]);
      expect(
        await viewer.query(api.feedback.trash.getDeletedCount, {
          organizationId,
        })
      ).toBe(0);
    }
  });
});

describe("restoring a rejected request", () => {
  const rejected = async () => {
    const workspace = await setup();
    await workspace.admin.mutation(api.feedback.publication.setState, {
      feedbackId: workspace.feedbackId,
      state: "rejected",
    });
    const feedback = await requestDoc(workspace.t, workspace.feedbackId);
    expect(feedback.deletedAt).toEqual(expect.any(Number));
    expect(feedback.publicationRejectedAt).toEqual(expect.any(Number));
    return workspace;
  };

  test("puts it back in the review queue, from the app", async () => {
    const { admin, feedbackId, organizationId } = await rejected();
    await admin.mutation(api.feedback.actions.restore, { id: feedbackId });
    const { items } = await admin.query(api.feedback.review.listPendingReview, {
      organizationId,
    });
    expect(items.map((item) => item._id)).toEqual([feedbackId]);
  });

  test("puts it back in the review queue, from the admin API", async () => {
    const { feedbackId, organizationId, t } = await rejected();
    await t.mutation(internal.admin_api.feedback.restoreFeedback, {
      feedbackId,
      organizationId,
    });
    const feedback = await requestDoc(t, feedbackId);
    expect(feedback.deletedAt).toBeUndefined();
    expect(feedback.publicationRejectedAt).toBeUndefined();
  });
});

describe("the review queue", () => {
  test("says who asked, why it is held and what it looks like", async () => {
    const { feedbackId, member, organizationId, t } = await setup();
    const other = await t.run(async (ctx) => {
      const id = await seedFeedback(ctx, organizationId, {
        title: "Autosave drafts",
        voteCount: 4,
      });
      await ctx.db.insert("duplicatePairs", {
        detectedAt: 1,
        feedbackIdA: feedbackId,
        feedbackIdB: id,
        organizationId,
        similarityScore: 0.9,
        status: "pending",
      });
      return id;
    });

    expect(
      await member.query(api.feedback.review.listPendingReview, {
        organizationId,
      })
    ).toMatchObject({
      canApprove: false,
      items: [
        {
          _id: feedbackId,
          askedFrom: "portal",
          author: { email: CUSTOMER.email, name: CUSTOMER.name },
          similarTo: { feedbackId: other, title: "Autosave drafts" },
          triage: null,
        },
      ],
    });
  });

  test("is closed to customers and other workspaces", async () => {
    const { customer, organizationId, outsider } = await setup();
    for (const viewer of [customer, outsider]) {
      await expect(
        viewer.query(api.feedback.review.listPendingReview, { organizationId })
      ).rejects.toThrow("You don't have access to this organization");
    }
  });
});
