/// <reference types="vite/client" />
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { hashSecretKey } from "../../feedback/api_auth";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const SECRET_KEY = "fb_sec_routes";
export const ADMIN_PREFIX = "/api/v1/admin/";

const seedPlan = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
) => {
  const now = Date.now();
  const stage = (name: string) =>
    ctx.db.insert("organizationStatuses", {
      color: "blue",
      createdAt: now,
      name,
      order: 0,
      organizationId,
      semanticStatus: "planned",
      updatedAt: now,
    });
  return {
    milestoneId: await ctx.db.insert("milestones", {
      color: "blue",
      createdAt: now,
      isPublic: true,
      name: "Autumn",
      order: 0,
      organizationId,
      status: "active",
      timeHorizon: "now",
      updatedAt: now,
    }),
    releaseId: await ctx.db.insert("releases", {
      createdAt: now,
      organizationId,
      title: "Autumn",
      updatedAt: now,
    }),
    statusId: await stage("Planned"),
    tagId: await ctx.db.insert("tags", {
      color: "blue",
      createdAt: now,
      name: "Bug",
      organizationId,
      slug: "bug",
      updatedAt: now,
    }),
  };
};

const seedPeople = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
) => {
  const now = Date.now();
  return {
    invitationId: await ctx.db.insert("invitations", {
      createdAt: now,
      email: "ann@acme.test",
      expiresAt: now + 1000,
      inviterId: "owner",
      organizationId,
      role: "member",
      status: "pending",
      token: "token",
    }),
    surveyId: await ctx.db.insert("surveys", {
      completionRate: 0,
      createdAt: now,
      createdBy: "owner",
      organizationId,
      responseCount: 0,
      status: "draft",
      title: "How was it?",
      triggerType: "manual",
      updatedAt: now,
    }),
  };
};

const seedFeedbackRecords = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
) => {
  const now = Date.now();
  const feedbackId = await seedFeedback(ctx, organizationId);
  const targetFeedbackId = await seedFeedback(ctx, organizationId);
  const storageId = await ctx.storage.store(new Blob(["png"]));
  return {
    commentId: await ctx.db.insert("comments", {
      authorId: "owner",
      body: "Thanks",
      createdAt: now,
      feedbackId,
      isOfficial: false,
      updatedAt: now,
    }),
    feedbackId,
    pairId: await ctx.db.insert("duplicatePairs", {
      detectedAt: now,
      feedbackIdA: feedbackId,
      feedbackIdB: targetFeedbackId,
      organizationId,
      similarityScore: 0.9,
      status: "pending",
    }),
    screenshotId: await ctx.db.insert("feedbackScreenshots", {
      captureSource: "widget",
      createdAt: now,
      feedbackId,
      filename: "shot.png",
      mimeType: "image/png",
      organizationId,
      size: 3,
      storageId,
    }),
    targetFeedbackId,
  };
};

const seedRecords = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
) => ({
  ...(await seedFeedbackRecords(ctx, organizationId)),
  ...(await seedPlan(ctx, organizationId)),
  ...(await seedPeople(ctx, organizationId)),
});

export type Records = Awaited<ReturnType<typeof seedRecords>>;

/** A workspace with one of everything, and ids that lead nowhere. */
export const setupAdminApi = async () => {
  const t = setupTest();
  const seeded = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "Agent",
      organizationId,
      publicKey: "fb_pub_routes",
      secretKeyHash: await hashSecretKey(SECRET_KEY),
    });
    const otherOrganizationId = await seedOrganization(ctx, { slug: "other" });
    const records = await seedRecords(ctx, organizationId);
    const gone = await seedRecords(ctx, organizationId);
    for (const id of Object.values(gone)) {
      await ctx.db.delete(id);
    }
    return {
      gone,
      organizationId,
      others: await seedRecords(ctx, otherOrganizationId),
      records,
    };
  });
  const send = async (path: string, init?: { body: string }) => {
    const response = await t.fetch(path, {
      ...init,
      headers: { Authorization: `Bearer ${SECRET_KEY}` },
      method: init ? "POST" : "GET",
    });
    const answer: { error?: string } | null = await response.json();
    return { error: answer?.error, status: response.status };
  };
  return { ...seeded, send, t };
};
