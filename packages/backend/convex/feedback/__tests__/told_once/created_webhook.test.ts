/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import { MEMBER, setupWorkspace } from "../workspace.fixtures";

const setup = async (overrides: Partial<Doc<"feedback">> = {}) => {
  const workspace = await setupWorkspace();
  const { admin, organizationId, t } = workspace;
  const feedbackId = await t.run(async (ctx) => {
    await ctx.db.insert("organizationWebhooks", {
      consecutiveFailures: 0,
      createdAt: Date.now(),
      events: ["feedback.created"],
      isActive: true,
      organizationId,
      secret: "secret",
      updatedAt: Date.now(),
      url: "https://hooks.example.com/reflet",
    });
    return await seedFeedback(ctx, organizationId, {
      isApproved: false,
      ...overrides,
    });
  });
  const setState = (state: "approved" | "internal" | "pending" | "rejected") =>
    admin.mutation(api.feedback.publication.setState, { feedbackId, state });
  const timesTold = () =>
    t.run(
      async (ctx) => (await ctx.db.query("webhookDeliveries").collect()).length
    );
  return { ...workspace, feedbackId, setState, timesTold };
};

describe("the feedback.created webhook", () => {
  test("is sent once, however often a request is approved again", async () => {
    const { setState, timesTold } = await setup();

    await setState("approved");
    expect(await timesTold()).toBe(1);

    await setState("pending");
    await setState("approved");
    await setState("internal");
    await setState("approved");
    expect(await timesTold()).toBe(1);
  });

  test("is not repeated for a request that was public before Reflet kept track", async () => {
    const { setState, timesTold } = await setup({ isApproved: true });

    await setState("pending");
    await setState("approved");

    expect(await timesTold()).toBe(0);
  });

  test("is not repeated when a customer rewords a public request", async () => {
    const {
      admin,
      customer,
      feedbackId,
      organizationId,
      setState,
      t,
      timesTold,
    } = await setup({ authorId: "user_customer" });
    await t.run((ctx) =>
      ctx.db.patch(organizationId, {
        feedbackSettings: { requireApproval: true },
      })
    );
    await setState("approved");

    await customer.mutation(api.feedback.mutations.update, {
      id: feedbackId,
      title: "Dark mode for the dashboard",
    });
    await admin.mutation(api.feedback.mutations.update, {
      id: feedbackId,
      isApproved: true,
    });

    expect(await timesTold()).toBe(1);
  });

  test("is sent when an admin approves a request that was rejected", async () => {
    const { admin, feedbackId, t, timesTold } = await setup({
      publicationRejectedAt: 1,
      publicationReviewedBy: MEMBER._id,
    });

    await admin.mutation(api.feedback.mutations.update, {
      id: feedbackId,
      isApproved: true,
    });

    expect((await t.run((ctx) => ctx.db.get(feedbackId)))?.isApproved).toBe(
      true
    );
    expect(await timesTold()).toBe(1);
  });
});
