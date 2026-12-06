/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { setupTest } from "../../test.helpers";

const OWNER = { _id: "user_owner", email: "owner@example.com" };

test("billing usage counts only feedback that is not in the trash", async () => {
  const t = setupTest({ authUsers: [OWNER] });
  const owner = t.withIdentity({ sessionId: OWNER._id, subject: OWNER._id });
  const { id: organizationId } = await owner.mutation(
    api.organizations.mutations.create,
    { name: "Acme", slug: "acme" }
  );
  await t.run(async (ctx) => {
    const now = Date.now();
    for (const deletedAt of [undefined, undefined, now]) {
      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: now,
        deletedAt,
        description: "",
        isApproved: true,
        isPinned: false,
        organizationId,
        status: "open",
        title: "Idea",
        updatedAt: now,
        voteCount: 0,
      });
    }
  });

  const status = await owner.query(api.billing.queries.getStatus, {
    organizationId,
  });

  expect(status?.usage.feedback).toBe(2);
});
