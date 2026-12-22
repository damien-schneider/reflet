/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { internal } from "../../_generated/api";
import { setupTest } from "../../test.helpers";
import { createFeedback, createOrg } from "./admin_api.fixture";

describe("admin_api_comments", () => {
  test("createComment posts an official comment and counts it", async () => {
    const t = setupTest();
    const orgId = await createOrg(t);
    const feedbackId = await createFeedback(t, orgId);

    const { id } = await t.mutation(internal.admin_api.comments.createComment, {
      body: "  Fixed in #12  ",
      feedbackId,
      organizationId: orgId,
    });

    const comment = await t.run(async (ctx) => ctx.db.get(id));
    const feedback = await t.run(async (ctx) => ctx.db.get(feedbackId));
    expect(comment).toMatchObject({ body: "Fixed in #12", isOfficial: true });
    expect(feedback?.commentCount).toBe(1);
  });

  test("createComment refuses feedback of another organization", async () => {
    const t = setupTest();
    const orgId = await createOrg(t);
    const otherOrgId = await createOrg(t);
    const feedbackId = await createFeedback(t, otherOrgId);

    await expect(
      t.mutation(internal.admin_api.comments.createComment, {
        body: "Hello",
        feedbackId,
        organizationId: orgId,
      })
    ).rejects.toThrow("Feedback not found");
  });

  test("createComment refuses an empty body", async () => {
    const t = setupTest();
    const orgId = await createOrg(t);
    const feedbackId = await createFeedback(t, orgId);

    await expect(
      t.mutation(internal.admin_api.comments.createComment, {
        body: "   ",
        feedbackId,
        organizationId: orgId,
      })
    ).rejects.toThrow("Comment body can't be empty");
  });
});
