/// <reference types="vite/client" />
import { afterAll, beforeAll, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

export const OWNER = {
  _id: "user_owner",
  email: "owner@acme.dev",
  name: "Olga",
};
export const ADMIN = {
  _id: "user_admin",
  email: "admin@acme.dev",
  image: "https://img.test/ada.png",
  name: "Ada",
};
export const MEMBER = {
  _id: "user_member",
  email: "member@acme.dev",
  emailVerified: true,
  name: "Mo",
};
/** Owns another workspace; must never see anything of this one. */
export const OUTSIDER = {
  _id: "user_outsider",
  email: "outsider@other.dev",
  name: "Otto",
};
/** Signed in, but not on the team. */
export const CUSTOMER = {
  _id: "user_customer",
  email: "cleo@customer.dev",
  emailVerified: true,
  name: "Cleo",
};
export const GUEST = {
  email: "guest@example.com",
  id: "5f0c2f0e-8a1b-4c7d-9e2f-3a4b5c6d7e8f",
};
export const GUEST_CREDENTIAL = { guestId: GUEST.id, kind: "guest" } as const;
export const PUSH = "notifications/push:sendPushNotification";
export const INBOX_ALERT = "support/email/inbox_alert:send";

interface ScheduledRecipient {
  to?: string;
  userId?: string;
}

// The support Resend client reads its key once, on first import, which can
// happen in scheduled work that finishes after a test: stub it per file.
export const stubSupportResendKeyForFile = () => {
  beforeAll(() => {
    vi.stubEnv("RESEND_SUPPORT_API_KEY", "re_test");
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });
};

export const setupSupportTeam = async (
  options: { adminName?: string; pro?: boolean } = {}
) => {
  const t = setupTest({
    authUsers: [
      OWNER,
      { ...ADMIN, name: options.adminName ?? ADMIN.name },
      MEMBER,
      OUTSIDER,
      CUSTOMER,
    ],
    stripeSubscriptionStatus: options.pro ? "active" : null,
  });
  const organizationId = await t.run(async (ctx) => {
    const otherOrgId = await seedOrganization(ctx, {
      name: "Other",
      slug: "other",
      supportEnabled: true,
    });
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: otherOrgId,
      role: "owner",
      userId: OUTSIDER._id,
    });
    const orgId = await seedOrganization(ctx, { supportEnabled: true });
    for (const [user, role] of [
      [OWNER, "owner"],
      [ADMIN, "admin"],
      [MEMBER, "member"],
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
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });

  const openGuestConversation = () =>
    t.mutation(api.support.conversations.create, {
      guestEmail: GUEST.email,
      guestId: GUEST.id,
      initialMessage: "My export is broken",
      organizationId,
    });

  const openCustomerConversation = () =>
    as(CUSTOMER).mutation(api.support.conversations.create, {
      initialMessage: "Where is my invoice?",
      organizationId,
      subject: "Invoice",
    });

  const readConversation = (conversationId: Id<"supportConversations">) =>
    t.run(async (ctx) => {
      const conversation = await ctx.db.get(conversationId);
      if (!conversation) {
        throw new Error("Conversation was not stored");
      }
      return conversation;
    });

  const reply = (conversationId: Id<"supportConversations">, body = "On it") =>
    as(ADMIN).mutation(api.support.messages.send, { body, conversationId });

  const sendAsGuest = (conversationId: Id<"supportConversations">) =>
    t.mutation(api.support.messages.send, {
      body: "Any news?",
      conversationId,
      credential: GUEST_CREDENTIAL,
    });

  const inAppRecipients = async () => {
    const notifications = await t.run((ctx) =>
      ctx.db.query("notifications").collect()
    );
    return notifications
      .filter((notification) => notification.type === "support_inbox_message")
      .map((notification) => notification.userId)
      .sort();
  };

  const scheduledArgs = async (name: string) => {
    const jobs = await t.run((ctx) =>
      ctx.db.system.query("_scheduled_functions").collect()
    );
    return jobs
      .filter((job) => job.name === name)
      .map((job): ScheduledRecipient => job.args[0]);
  };

  const alertedEmails = async () =>
    (await scheduledArgs(INBOX_ALERT)).map((args) => args.to).sort();

  return {
    alertedEmails,
    as,
    inAppRecipients,
    openCustomerConversation,
    openGuestConversation,
    organizationId,
    readConversation,
    reply,
    scheduledArgs,
    sendAsGuest,
    t,
  };
};
