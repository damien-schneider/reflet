import type { Doc } from "../../_generated/dataModel";
import type { FeedbackStatusValue } from "../../shared/validators";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

export const MEMBER = {
  _id: "user_member",
  email: "leo@acme.test",
  image: "https://img.test/leo.png",
  name: "Leo",
};
export const ADA = { _id: "user_ada", email: "ada@mail.test", name: "Ada" };
export const LINK_USER = {
  _id: "user_link",
  email: "grace@mail.test",
  name: "grace@mail.test",
};

export async function setupPortal(
  overrides: Partial<Doc<"organizations">> = {}
) {
  const t = setupTest({ authUsers: [MEMBER, ADA, LINK_USER] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx, overrides);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "member",
      userId: MEMBER._id,
    });
    return orgId;
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });
  const add = (title: string, fields: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, { title, ...fields }));
  const addStage = (
    name: string,
    semanticStatus: FeedbackStatusValue,
    order = 0
  ) =>
    t.run((ctx) =>
      ctx.db.insert("organizationStatuses", {
        color: "blue",
        createdAt: Date.now(),
        name,
        order,
        organizationId,
        semanticStatus,
        updatedAt: Date.now(),
      })
    );
  return { add, addStage, as, organizationId, t };
}

export const titles = (list: { items: { title: string }[] }) =>
  list.items.map((idea) => idea.title);

/** None of these may reach a visitor. */
export const HIDDEN: [string, Partial<Doc<"feedback">>][] = [
  ["waiting for review", { isApproved: false }],
  ["internal", { isInternal: true }],
  ["deleted", { deletedAt: 1 }],
  ["merged", { isMerged: true }],
  ["rejected", { publicationRejectedAt: 1 }],
];
