/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../../_generated/api";
import schema from "../../schema";
import { modules } from "../../test.helpers";

import { createFeedback, createOrg } from "./admin_api.fixture";

describe("admin_api_feedback - comment mutations", () => {
  test("updateComment should update body", async () => {
    const t = convexTest(schema, modules);
    const orgId = await createOrg(t);
    const feedbackId = await createFeedback(t, orgId);

    const commentId = await t.run(async (ctx) =>
      ctx.db.insert("comments", {
        body: "Original",
        createdAt: Date.now(),
        feedbackId,
        isOfficial: false,
        updatedAt: Date.now(),
      })
    );

    await t.mutation(internal.admin_api.feedback.updateComment, {
      body: "Updated comment",
      commentId,
      organizationId: orgId,
    });

    const comment = await t.run(async (ctx) => ctx.db.get(commentId));
    expect(comment?.body).toBe("Updated comment");
  });

  test("updateComment should reject comment from other org", async () => {
    const t = convexTest(schema, modules);
    const orgId = await createOrg(t);
    const otherOrgId = await t.run(async (ctx) =>
      ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Other",
        slug: "other",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      })
    );

    const feedbackId = await createFeedback(t, orgId);
    const commentId = await t.run(async (ctx) =>
      ctx.db.insert("comments", {
        body: "Hello",
        createdAt: Date.now(),
        feedbackId,
        isOfficial: false,
        updatedAt: Date.now(),
      })
    );

    await expect(
      t.mutation(internal.admin_api.feedback.updateComment, {
        body: "Hacked",
        commentId,
        organizationId: otherOrgId,
      })
    ).rejects.toThrow("Comment not found in this organization");
  });

  test("deleteComment should remove comment, replies, and update count", async () => {
    const t = convexTest(schema, modules);
    const orgId = await createOrg(t);
    const feedbackId = await createFeedback(t, orgId);

    await t.run(async (ctx) => ctx.db.patch(feedbackId, { commentCount: 3 }));

    const commentId = await t.run(async (ctx) =>
      ctx.db.insert("comments", {
        body: "Parent",
        createdAt: Date.now(),
        feedbackId,
        isOfficial: false,
        updatedAt: Date.now(),
      })
    );

    await t.run(async (ctx) =>
      ctx.db.insert("comments", {
        body: "Reply",
        createdAt: Date.now(),
        feedbackId,
        isOfficial: false,
        parentId: commentId,
        updatedAt: Date.now(),
      })
    );

    await t.mutation(internal.admin_api.feedback.deleteComment, {
      commentId,
      organizationId: orgId,
    });

    const remaining = await t.run(async (ctx) =>
      ctx.db.query("comments").collect()
    );
    expect(remaining).toHaveLength(0);

    const fb = await t.run(async (ctx) => ctx.db.get(feedbackId));

    expect(fb?.commentCount).toBe(1);
  });

  test("markCommentOfficial should toggle isOfficial", async () => {
    const t = convexTest(schema, modules);
    const orgId = await createOrg(t);
    const feedbackId = await createFeedback(t, orgId);

    const commentId = await t.run(async (ctx) =>
      ctx.db.insert("comments", {
        body: "Response",
        createdAt: Date.now(),
        feedbackId,
        isOfficial: false,
        updatedAt: Date.now(),
      })
    );

    await t.mutation(internal.admin_api.feedback.markCommentOfficial, {
      commentId,
      isOfficial: true,
      organizationId: orgId,
    });

    let comment = await t.run(async (ctx) => ctx.db.get(commentId));
    expect(comment?.isOfficial).toBe(true);

    await t.mutation(internal.admin_api.feedback.markCommentOfficial, {
      commentId,
      isOfficial: false,
      organizationId: orgId,
    });

    comment = await t.run(async (ctx) => ctx.db.get(commentId));
    expect(comment?.isOfficial).toBe(false);
  });
});
