/// <reference types="vite/client" />

import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const MEMBER = { _id: "user_member", email: "member@example.com" };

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
    const milestone = await ctx.db.insert("milestones", {
      color: "blue",
      createdAt: Date.now(),
      isPublic: true,
      name: "Q3",
      order: 0,
      organizationId: orgId,
      status: "active",
      timeHorizon: "now",
      updatedAt: Date.now(),
    });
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
