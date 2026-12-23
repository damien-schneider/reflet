/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import { INVITATION_TTL_MS } from "../invitations";

const OWNER = { _id: "user_owner", email: "owner@acme.test" };
const ADMIN = { _id: "user_admin", email: "admin@acme.test" };
const INVITEE = {
  _id: "user_invitee",
  email: "Invitee@Acme.test",
  emailVerified: true,
};
const LINK_HOLDER = {
  _id: "user_holder",
  email: "holder@else.test",
  emailVerified: true,
};
const INVITATION_BURST = 20;

const setup = async (stripeSubscriptionStatus: string | null = "active") => {
  const t = setupTest({
    authUsers: [OWNER, ADMIN, INVITEE, LINK_HOLDER],
    stripeSubscriptionStatus,
  });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    for (const [user, role] of [
      [OWNER, "owner"],
      [ADMIN, "admin"],
    ] as const) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: orgId,
        role,
        userId: user._id,
      });
    }
    return orgId;
  });
  const as = (userId: string) =>
    t.withIdentity({ sessionId: userId, subject: userId });
  return { as, organizationId, t };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("only the invited address can accept an invitation", async () => {
  const { as, organizationId, t } = await setup();
  const { token } = await as(OWNER._id).mutation(
    api.organizations.invitations.create,
    { email: "invitee@acme.test", organizationId, role: "admin" }
  );

  await expect(
    as(LINK_HOLDER._id).mutation(api.organizations.invitation_actions.accept, {
      token,
    })
  ).rejects.toThrow("This invitation was sent to another email address");

  await as(INVITEE._id).mutation(api.organizations.invitation_actions.accept, {
    token,
  });
  const roles = await t.run(async (ctx) => {
    const members = await ctx.db
      .query("organizationMembers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", organizationId)
      )
      .collect();
    return Object.fromEntries(members.map((m) => [m.userId, m.role]));
  });
  expect(roles[INVITEE._id]).toBe("admin");
  expect(roles[LINK_HOLDER._id]).toBeUndefined();
});

test("an admin cannot invite another admin, only members", async () => {
  const { as, organizationId } = await setup();
  const admin = as(ADMIN._id);

  await expect(
    admin.mutation(api.organizations.invitations.create, {
      email: "sock@puppet.test",
      organizationId,
      role: "admin",
    })
  ).rejects.toThrow("Only the owner can invite admins");

  const invite = await admin.mutation(api.organizations.invitations.create, {
    email: "member@new.test",
    organizationId,
    role: "member",
  });
  expect(invite.token).toBeTruthy();
});

test("cancelling invitations does not refill the invitation email budget", async () => {
  const { as, organizationId } = await setup();
  const owner = as(OWNER._id);

  for (let index = 0; index < INVITATION_BURST; index++) {
    const { invitationId } = await owner.mutation(
      api.organizations.invitations.create,
      { email: `target${index}@spam.test`, organizationId, role: "member" }
    );
    await owner.mutation(api.organizations.invitation_actions.cancel, {
      invitationId,
    });
  }

  await expect(
    owner.mutation(api.organizations.invitations.create, {
      email: "one-more@spam.test",
      organizationId,
      role: "member",
    })
  ).rejects.toThrow("RateLimited");
});

test("a paying org invites past the free member limit", async () => {
  const { as, organizationId } = await setup("active");
  const owner = as(OWNER._id);

  for (const email of ["third@acme.test", "fourth@acme.test"]) {
    await owner.mutation(api.organizations.invitations.create, {
      email,
      organizationId,
      role: "member",
    });
  }
});

test("a free org stops at three members including pending invitations", async () => {
  const { as, organizationId } = await setup(null);
  const owner = as(OWNER._id);
  await owner.mutation(api.organizations.invitations.create, {
    email: "third@acme.test",
    organizationId,
    role: "member",
  });

  await expect(
    owner.mutation(api.organizations.invitations.create, {
      email: "fourth@acme.test",
      organizationId,
      role: "member",
    })
  ).rejects.toThrow(
    "The Free plan holds 3 members, pending invitations included."
  );
});

test("an expired invitation frees its seat and the address can be invited again", async () => {
  const { as, organizationId } = await setup(null);
  const owner = as(OWNER._id);
  await owner.mutation(api.organizations.invitations.create, {
    email: "third@acme.test",
    organizationId,
    role: "member",
  });

  vi.advanceTimersByTime(INVITATION_TTL_MS + 1);

  const again = await owner.mutation(api.organizations.invitations.create, {
    email: "third@acme.test",
    organizationId,
    role: "member",
  });
  expect(again.token).toBeTruthy();
});

test("a link that no longer opens says what happened to it", async () => {
  const { as, organizationId, t } = await setup();
  const { invitationId, token } = await as(OWNER._id).mutation(
    api.organizations.invitations.create,
    { email: LINK_HOLDER.email, organizationId, role: "member" }
  );
  const accept = () =>
    as(LINK_HOLDER._id).mutation(api.organizations.invitation_actions.accept, {
      token,
    });

  vi.advanceTimersByTime(INVITATION_TTL_MS + 1);
  await expect(accept()).rejects.toThrow("has expired. Ask for a new one.");

  await t.run((ctx) => ctx.db.patch(invitationId, { status: "accepted" }));
  await expect(accept()).rejects.toThrow("was used already.");

  await t.run((ctx) => ctx.db.delete(invitationId));
  await expect(accept()).rejects.toThrow("was withdrawn. Ask for a new one.");
});

test("resending an expired invitation renews the link it emails", async () => {
  const { as, organizationId } = await setup();
  const { invitationId, token } = await as(OWNER._id).mutation(
    api.organizations.invitations.create,
    { email: LINK_HOLDER.email, organizationId, role: "member" }
  );

  vi.advanceTimersByTime(INVITATION_TTL_MS + 1);
  await as(OWNER._id).mutation(api.organizations.invitation_actions.resend, {
    invitationId,
  });

  await expect(
    as(LINK_HOLDER._id).mutation(api.organizations.invitation_actions.accept, {
      token,
    })
  ).resolves.toBeTruthy();
});

test("an invitee who already has an account is told by push", async () => {
  const { as, organizationId, t } = await setup();
  const { token } = await as(OWNER._id).mutation(
    api.organizations.invitations.create,
    { email: LINK_HOLDER.email, organizationId, role: "member" }
  );
  await as(OWNER._id).mutation(api.organizations.invitations.create, {
    email: "newcomer@else.test",
    organizationId,
    role: "member",
  });

  const pushes = await t.run(async (ctx) =>
    (await ctx.db.system.query("_scheduled_functions").collect()).filter(
      (job) => job.name === "notifications/push:sendPushNotification"
    )
  );
  expect(pushes.map((job) => job.args[0])).toEqual([
    expect.objectContaining({
      type: "invitation",
      url: `/invite/${token}`,
      userId: LINK_HOLDER._id,
    }),
  ]);
});
