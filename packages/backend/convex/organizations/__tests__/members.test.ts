/// <reference types="vite/client" />

import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "admin-1", email: "admin@acme.test" };
const OTHER_ADMIN = { _id: "admin-2", email: "second-admin@acme.test" };

async function setup() {
  const t = setupTest({ authUsers: [ADMIN, OTHER_ADMIN] });
  const seeded = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const adminMemberId = await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "admin",
      userId: ADMIN._id,
    });
    const otherAdminMemberId = await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "admin",
      userId: OTHER_ADMIN._id,
    });
    return { adminMemberId, organizationId, otherAdminMemberId };
  });
  const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  return { admin, t, ...seeded };
}

describe("organization members", () => {
  test("an admin can leave the organization", async () => {
    const { admin, adminMemberId, organizationId, t } = await setup();

    await admin.mutation(api.organizations.members.remove, {
      memberId: adminMemberId,
      organizationId,
    });

    expect(await t.run(async (ctx) => ctx.db.get(adminMemberId))).toBeNull();
  });

  test("an admin still cannot remove another admin", async () => {
    const { admin, organizationId, otherAdminMemberId } = await setup();

    await expect(
      admin.mutation(api.organizations.members.remove, {
        memberId: otherAdminMemberId,
        organizationId,
      })
    ).rejects.toThrow("Only the owner can remove an admin");
  });
});
