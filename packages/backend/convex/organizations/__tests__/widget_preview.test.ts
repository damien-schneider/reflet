/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

async function setup() {
  const t = setupTest({ authUsers: [MEMBER, OUTSIDER] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "member",
      userId: MEMBER._id,
    });
    return orgId;
  });
  const previewFor = (user: { _id: string }) =>
    t
      .withIdentity({ sessionId: user._id, subject: user._id })
      .query(api.organizations.widget_preview.get, { organizationId });
  return { organizationId, previewFor };
}

test("a member gets what the widget would load, by path", async () => {
  const { organizationId, previewFor } = await setup();
  const answers = await previewFor(MEMBER);

  expect(Object.keys(answers ?? {}).sort()).toEqual([
    "/api/v1/feedback",
    "/api/v1/feedback/changelog",
    "/api/v1/feedback/list",
    "/api/v1/feedback/roadmap",
  ]);
  expect(JSON.parse(answers?.["/api/v1/feedback"] ?? "null")).toMatchObject({
    id: organizationId,
  });
  expect(JSON.parse(answers?.["/api/v1/feedback/list"] ?? "null")).toEqual({
    hasMore: false,
    items: [],
    total: 0,
  });
});

test("nobody outside the workspace sees it", async () => {
  const { previewFor } = await setup();
  expect(await previewFor(OUTSIDER)).toBeNull();
});
