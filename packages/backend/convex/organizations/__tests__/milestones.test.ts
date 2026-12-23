/// <reference types="vite/client" />

import { expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const MEMBER = { _id: "user_member", email: "member@example.com" };

const seedMilestone = (ctx: MutationCtx, organizationId: Id<"organizations">) =>
  ctx.db.insert("milestones", {
    color: "blue",
    createdAt: Date.now(),
    isPublic: true,
    name: "Q3",
    order: 0,
    organizationId,
    status: "active",
    timeHorizon: "now",
    updatedAt: Date.now(),
  });

test("every request of a milestone comes with the workspace’s own stage name", async () => {
  const t = setupTest();
  const { milestoneId, organizationId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    const stageId = await ctx.db.insert("organizationStatuses", {
      color: "purple",
      createdAt: Date.now(),
      name: "On the bench",
      order: 0,
      organizationId: orgId,
      semanticStatus: "in_progress",
      updatedAt: Date.now(),
    });
    const milestone = await seedMilestone(ctx, orgId);
    for (const organizationStatusId of [stageId, undefined]) {
      await ctx.db.insert("milestoneFeedback", {
        addedAt: Date.now(),
        feedbackId: await seedFeedback(ctx, orgId, {
          organizationStatusId,
          status: "in_progress",
        }),
        milestoneId: milestone,
      });
    }
    return { milestoneId: milestone, organizationId: orgId };
  });
  const stage = { color: "purple", name: "On the bench" };

  const [listed] = await t.query(api.organizations.milestones.list, {
    organizationId,
  });
  const detail = await t.query(api.organizations.milestones.get, {
    id: milestoneId,
  });
  const forApi = await t.query(internal.admin_api.milestones.getMilestone, {
    milestoneId,
    organizationId,
  });
  for (const requests of [
    listed?.feedbackPreview,
    detail?.feedback,
    forApi.linkedFeedback,
  ]) {
    expect(requests).toMatchObject([
      { organizationStatus: stage },
      { organizationStatus: null },
    ]);
  }
});

test("trashed and merged feedback stop counting toward a milestone", async () => {
  const t = setupTest({ authUsers: [MEMBER] });
  const { liveId, milestoneId, organizationId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "member",
      userId: MEMBER._id,
    });
    const milestone = await seedMilestone(ctx, orgId);
    const live = await seedFeedback(ctx, orgId);
    const trashed = await seedFeedback(ctx, orgId, {
      deletedAt: Date.now(),
      status: "completed",
    });
    const merged = await seedFeedback(ctx, orgId, {
      isMerged: true,
      status: "completed",
    });
    for (const feedbackId of [live, trashed, merged]) {
      await ctx.db.insert("milestoneFeedback", {
        addedAt: Date.now(),
        addedBy: MEMBER._id,
        feedbackId,
        milestoneId: milestone,
      });
    }
    return { liveId: live, milestoneId: milestone, organizationId: orgId };
  });
  const asMember = t.withIdentity({
    sessionId: MEMBER._id,
    subject: MEMBER._id,
  });

  const detail = await asMember.query(api.organizations.milestones.get, {
    id: milestoneId,
  });
  expect(detail?.feedback).toEqual([expect.objectContaining({ _id: liveId })]);
  expect(detail?.progress).toMatchObject({ completed: 0, total: 1 });

  const [listed] = await asMember.query(api.organizations.milestones.list, {
    organizationId,
  });
  expect(listed?.progress).toMatchObject({ completed: 0, total: 1 });
});

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

const JANUARY_15 = Date.UTC(2027, 0, 15);
const HOUR = 60 * 60 * 1000;

const setupWorkspace = async () => {
  const t = setupTest({ authUsers: [ADMIN, MEMBER, OUTSIDER] });
  const organizationId = await t.run(async (ctx) => {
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
    return orgId;
  });
  const as = (userId: string) =>
    t.withIdentity({ sessionId: userId, subject: userId });
  const milestoneId = await as(ADMIN._id).mutation(
    api.organizations.milestones.create,
    {
      color: "blue",
      name: "Mobile app",
      organizationId,
      targetDate: JANUARY_15,
      timeHorizon: "next_month",
    }
  );
  const milestone = () => t.run((ctx) => ctx.db.get(milestoneId));
  return { as, milestone, milestoneId, organizationId, t };
};

test("completing a milestone dates it, and reopening it clears the date", async () => {
  const { as, milestone, milestoneId } = await setupWorkspace();
  const update = (change: { status: "active" | "completed" }) =>
    as(ADMIN._id).mutation(api.organizations.milestones.update, {
      id: milestoneId,
      ...change,
    });

  await update({ status: "completed" });
  const completedAt = (await milestone())?.completedAt;
  expect(completedAt).toBeTypeOf("number");
  await update({ status: "completed" });
  expect((await milestone())?.completedAt).toBe(completedAt);

  await update({ status: "active" });
  expect(await milestone()).not.toHaveProperty("completedAt");
  expect(await milestone()).toMatchObject({
    name: "Mobile app",
    targetDate: JANUARY_15,
  });
});

test("a target date is kept as a day, whatever clock it was picked on", async () => {
  const { as, milestone, milestoneId, organizationId } = await setupWorkspace();
  const admin = as(ADMIN._id);
  const midnightIn = {
    newYork: JANUARY_15 + 5 * HOUR,
    tokyo: JANUARY_15 - 9 * HOUR,
  };

  await admin.mutation(api.organizations.milestones.update, {
    id: milestoneId,
    targetDate: midnightIn.tokyo,
  });
  expect((await milestone())?.targetDate).toBe(JANUARY_15);

  await admin.mutation(api.organizations.milestones.create, {
    color: "blue",
    name: "From New York",
    organizationId,
    targetDate: midnightIn.newYork,
    timeHorizon: "now",
  });
  const listed = await admin.query(api.organizations.milestones.list, {
    organizationId,
  });
  expect(listed.map(({ targetDate }) => targetDate)).toEqual([
    JANUARY_15,
    JANUARY_15,
  ]);
});

test("a change of something else leaves the target date alone", async () => {
  const { as, milestone, milestoneId } = await setupWorkspace();
  await as(ADMIN._id).mutation(api.organizations.milestones.update, {
    id: milestoneId,
    name: "Mobile app 2",
  });
  expect(await milestone()).toMatchObject({
    name: "Mobile app 2",
    targetDate: JANUARY_15,
  });
});

test("the target date can be cleared", async () => {
  const { as, milestone, milestoneId } = await setupWorkspace();
  await as(ADMIN._id).mutation(api.organizations.milestones.update, {
    clearTargetDate: true,
    id: milestoneId,
  });
  expect(await milestone()).not.toHaveProperty("targetDate");
});

test("only admins of the workspace change milestones and what they hold", async () => {
  const { as, milestoneId, organizationId, t } = await setupWorkspace();
  const { foreignId, requestId } = await t.run(async (ctx) => ({
    foreignId: await seedFeedback(
      ctx,
      await seedOrganization(ctx, { slug: "other" })
    ),
    requestId: await seedFeedback(ctx, organizationId),
  }));
  const link = { feedbackId: requestId, milestoneId };

  for (const [userId, refusal] of [
    [MEMBER._id, "Only admins can"],
    [OUTSIDER._id, "You don’t have access"],
  ] as const) {
    const actor = as(userId);
    await expect(
      actor.mutation(api.organizations.milestones.update, {
        id: milestoneId,
        name: "Mine",
      })
    ).rejects.toThrow(refusal);
    await expect(
      actor.mutation(api.organizations.milestone_actions.addFeedback, link)
    ).rejects.toThrow(refusal);
    await expect(
      actor.mutation(api.organizations.milestone_actions.remove, {
        id: milestoneId,
      })
    ).rejects.toThrow(refusal);
  }

  const admin = as(ADMIN._id);
  await expect(
    admin.mutation(api.organizations.milestone_actions.addFeedback, {
      feedbackId: foreignId,
      milestoneId,
    })
  ).rejects.toThrow("This request no longer exists");
  const linkId = await admin.mutation(
    api.organizations.milestone_actions.addFeedback,
    link
  );
  expect(
    await admin.mutation(api.organizations.milestone_actions.addFeedback, link)
  ).toBe(linkId);

  await admin.mutation(api.organizations.milestone_actions.remove, {
    id: milestoneId,
  });
  expect(
    await t.run((ctx) => ctx.db.query("milestoneFeedback").collect())
  ).toEqual([]);
});
