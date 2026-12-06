/// <reference types="vite/client" />

import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };

test("deleting a status cannot move its feedback onto the status being deleted", async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const { feedbackId, statusId } = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "admin",
      userId: ADMIN._id,
    });
    const status = await ctx.db.insert("organizationStatuses", {
      color: "blue",
      createdAt: Date.now(),
      name: "Planned",
      order: 0,
      organizationId,
      semanticStatus: "planned",
      updatedAt: Date.now(),
    });
    const feedback = await seedFeedback(ctx, organizationId, {
      organizationStatusId: status,
    });
    return { feedbackId: feedback, statusId: status };
  });
  const asAdmin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });

  await expect(
    asAdmin.mutation(api.organizations.status_mutations.remove, {
      id: statusId,
      moveToStatusId: statusId,
    })
  ).rejects.toThrow("Move feedback to a different status before deleting");

  await t.run(async (ctx) => {
    expect(await ctx.db.get(statusId)).not.toBeNull();
    const feedback = await ctx.db.get(feedbackId);
    expect(feedback?.organizationStatusId).toBe(statusId);
  });
});

test("a status name made only of spaces is rejected", async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "admin",
      userId: ADMIN._id,
    });
    return orgId;
  });
  const asAdmin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });

  await expect(
    asAdmin.mutation(api.organizations.status_mutations.create, {
      color: "blue",
      name: "   ",
      organizationId,
    })
  ).rejects.toThrow("Status name can’t be empty");
});
