import type { Doc, Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import type { AuthTestUser, TestContext } from "../../test.helpers";
import { setupTest } from "../../test.helpers";

export const ADMIN = {
  _id: "user_admin",
  email: "maya@acme.test",
  image: "https://cdn.acme.test/maya.png",
  name: "Maya Chen",
};
export const MEMBER = {
  _id: "user_member",
  email: "theo@acme.test",
  name: "Theo Martin",
};
export const CUSTOMER = {
  _id: "user_customer",
  email: "sofia@customer.test",
  name: "Sofia Klein",
};
export const OUTSIDER = {
  _id: "user_outsider",
  email: "olga@other.test",
  name: "Olga",
};

const USERS = [ADMIN, MEMBER, CUSTOMER, OUTSIDER];

/**
 * A public workspace with an admin and a member, a customer with an account,
 * and an outsider who owns another workspace.
 */
export async function setupWorkspace(
  organization: Partial<Doc<"organizations">> = {},
  authUsers: AuthTestUser[] = USERS
) {
  const t = setupTest({ authUsers });
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx, organization);
    const otherOrganizationId = await seedOrganization(ctx, {
      isPublic: false,
      name: "Other",
      slug: "other",
    });
    const members = [
      { organizationId, role: "admin", userId: ADMIN._id },
      { organizationId, role: "member", userId: MEMBER._id },
      {
        organizationId: otherOrganizationId,
        role: "owner",
        userId: OUTSIDER._id,
      },
    ] as const;
    for (const member of members) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        ...member,
      });
    }
    return { organizationId, otherOrganizationId };
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });
  return {
    ...ids,
    admin: as(ADMIN),
    customer: as(CUSTOMER),
    member: as(MEMBER),
    outsider: as(OUTSIDER),
    t,
  };
}

export const requestDoc = async (
  t: TestContext,
  feedbackId: Id<"feedback">
): Promise<Doc<"feedback">> => {
  const feedback = await t.run((ctx) => ctx.db.get(feedbackId));
  if (!feedback) {
    throw new Error("Request not found");
  }
  return feedback;
};

export const seedExternalUser = (
  t: TestContext,
  organizationId: Id<"organizations">,
  overrides: Partial<Doc<"externalUsers">> = {}
): Promise<Id<"externalUsers">> =>
  t.run((ctx) =>
    ctx.db.insert("externalUsers", {
      createdAt: Date.now(),
      externalId: "ann",
      lastSeenAt: Date.now(),
      organizationId,
      ...overrides,
    })
  );
