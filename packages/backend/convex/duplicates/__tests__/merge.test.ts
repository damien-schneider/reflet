/// <reference types="vite/client" />

import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };

const setup = async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const seeded = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "admin",
      userId: ADMIN._id,
    });
    const kept = await seedFeedback(ctx, organizationId);
    const trashed = await seedFeedback(ctx, organizationId, {
      deletedAt: Date.now(),
      title: "Draft disappears after saving",
    });
    const pairId = await ctx.db.insert("duplicatePairs", {
      detectedAt: Date.now(),
      feedbackIdA: kept,
      feedbackIdB: trashed,
      organizationId,
      similarityScore: 0.9,
      status: "pending",
    });
    return { kept, organizationId, pairId, trashed };
  });
  const asAdmin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  return { asAdmin, t, ...seeded };
};

describe("duplicate review", () => {
  test("a pair whose feedback is in the trash leaves the queue", async () => {
    const { asAdmin, organizationId } = await setup();

    const pending = await asAdmin.query(
      api.duplicates.merge.getPendingDuplicates,
      { organizationId }
    );

    expect(pending).toEqual([]);
  });

  test("feedback in the trash cannot be merged or merged into", async () => {
    const { asAdmin, kept, pairId, trashed } = await setup();

    await expect(
      asAdmin.mutation(api.duplicates.merge.mergeFeedback, {
        pairId,
        sourceFeedbackId: kept,
        targetFeedbackId: trashed,
      })
    ).rejects.toThrow("One of the two was deleted or merged already.");
    await expect(
      asAdmin.mutation(api.duplicates.merge.mergeFeedback, {
        pairId,
        sourceFeedbackId: trashed,
        targetFeedbackId: kept,
      })
    ).rejects.toThrow("One of the two was deleted or merged already.");
  });
});
