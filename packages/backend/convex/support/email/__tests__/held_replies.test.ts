/// <reference types="vite/client" />

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import {
  scheduledFunctionNames,
  seedOrganization,
} from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";

const ADMIN = { _id: "user_admin", email: "team@acme.test", name: "Sam" };
const GUEST_EMAIL = "jane@example.com";
const DELIVER_ADMIN_REPLY = "support/email/render:deliverAdminReply";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("RESEND_SUPPORT_API_KEY", "re_test");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

/** A visitor asked, and has not confirmed the address yet. */
const setup = async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx, { supportEnabled: true });
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "owner",
      userId: ADMIN._id,
    });
    return orgId;
  });
  const conversationId = await t.mutation(api.support.conversations.create, {
    guestEmail: GUEST_EMAIL,
    guestId: "5f0c2f0e-8a1b-4c7d-9e2f-3a4b5c6d7e8f",
    initialMessage: "Checkout fails",
    organizationId,
  });
  const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });

  const replyTooEarly = async (): Promise<Id<"supportMessages">> => {
    const messageId = await admin.mutation(api.support.messages.send, {
      body: "Fixed, try again",
      conversationId,
    });
    await t.action(internal.support.email.render.deliverAdminReply, {
      messageId,
    });
    return messageId;
  };
  const deliveries = async () =>
    (await t.run((ctx) => scheduledFunctionNames(ctx))).filter(
      (name) => name === DELIVER_ADMIN_REPLY
    ).length;
  const confirm = async () => {
    const token = await t.run(
      async (ctx) =>
        (await ctx.db.query("supportContacts").unique())?.verificationToken
    );
    await t.mutation(api.support.email.contacts.confirmContact, {
      token: token ?? "",
    });
  };
  return { confirm, conversationId, deliveries, replyTooEarly, t };
};

test("confirming the address sends the reply that waited for it", async () => {
  const { confirm, deliveries, replyTooEarly, t } = await setup();
  const messageId = await replyTooEarly();
  const before = await deliveries();

  await confirm();

  expect(await deliveries()).toBe(before + 1);
  await t.action(internal.support.email.render.deliverAdminReply, {
    messageId,
  });
  const reply = await t.run((ctx) => ctx.db.get(messageId));
  expect(reply?.outboundEmail).toMatchObject({ mode: "notice" });
});

test("a reply already read in the chat is not emailed afterwards", async () => {
  const { confirm, conversationId, deliveries, replyTooEarly, t } =
    await setup();
  await replyTooEarly();
  await t.run((ctx) => ctx.db.patch(conversationId, { userUnreadCount: 0 }));
  const before = await deliveries();

  await confirm();

  expect(await deliveries()).toBe(before);
});

test("without a reply there is nothing to send", async () => {
  const { confirm, deliveries } = await setup();

  await confirm();

  expect(await deliveries()).toBe(0);
});
