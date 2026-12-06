/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import schema from "../../schema";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { modules, setupTest } from "../../test.helpers";

const THIRTY_ONE_DAYS_MS = 31 * 86_400_000;

test("purging trashed feedback also removes its screenshots and duplicate pairs", async () => {
  const t = convexTest(schema, modules);
  const { storageId } = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const purged = await seedFeedback(ctx, organizationId, {
      deletedAt: Date.now() - THIRTY_ONE_DAYS_MS,
    });
    const kept = await seedFeedback(ctx, organizationId);
    const uploaded = await ctx.storage.store(new Blob(["png"]));
    await ctx.db.insert("feedbackScreenshots", {
      captureSource: "upload",
      createdAt: Date.now(),
      feedbackId: purged,
      filename: "screen.png",
      mimeType: "image/png",
      organizationId,
      size: 3,
      storageId: uploaded,
    });
    await ctx.db.insert("duplicatePairs", {
      detectedAt: Date.now(),
      feedbackIdA: kept,
      feedbackIdB: purged,
      organizationId,
      similarityScore: 0.9,
      status: "pending",
    });
    return { storageId: uploaded };
  });

  await t.mutation(internal.feedback.cleanup.permanentlyDeleteOldFeedback, {});

  await t.run(async (ctx) => {
    expect(await ctx.db.query("feedbackScreenshots").collect()).toEqual([]);
    expect(await ctx.db.query("duplicatePairs").collect()).toEqual([]);
    expect(await ctx.storage.getUrl(storageId)).toBeNull();
  });
});

test("only admins can delete trashed feedback for good, and only from the trash", async () => {
  const admin = { _id: "user_admin", email: "admin@example.com" };
  const member = { _id: "user_member", email: "member@example.com" };
  const t = setupTest({ authUsers: [admin, member] });
  const { liveId, trashedId } = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    for (const [userId, role] of [
      [admin._id, "admin"],
      [member._id, "member"],
    ] as const) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId,
        role,
        userId,
      });
    }
    return {
      liveId: await seedFeedback(ctx, organizationId),
      trashedId: await seedFeedback(ctx, organizationId, {
        deletedAt: Date.now(),
      }),
    };
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });

  await expect(
    as(member).mutation(api.feedback.trash.permanentlyDelete, {
      id: trashedId,
    })
  ).rejects.toThrow("Only admins can delete feedback permanently");
  await expect(
    as(admin).mutation(api.feedback.trash.permanentlyDelete, { id: liveId })
  ).rejects.toThrow("Move feedback to the trash before deleting it");

  await as(admin).mutation(api.feedback.trash.permanentlyDelete, {
    id: trashedId,
  });

  await t.run(async (ctx) => {
    expect(await ctx.db.get(trashedId)).toBeNull();
    expect(await ctx.db.get(liveId)).not.toBeNull();
  });
});
