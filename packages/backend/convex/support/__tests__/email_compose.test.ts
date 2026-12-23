/// <reference types="vite/client" />
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import {
  ADMIN,
  MEMBER,
  setupSupportTeam as setup,
  stubSupportResendKeyForFile,
} from "./team.fixtures";

stubSupportResendKeyForFile();

afterEach(() => {
  vi.useRealTimers();
});

describe("starting an email conversation", () => {
  const draft = {
    body: "Following up on your trial",
    subject: "Your trial",
    to: "Lead@Example.com",
  };

  test("a free organization is told it is a Pro feature", async () => {
    const { as, organizationId } = await setup();

    await expect(
      as(ADMIN).mutation(api.support.email.compose.startEmailConversation, {
        ...draft,
        organizationId,
      })
    ).rejects.toThrow("Pro feature");
  });

  test("a Pro organization without a verified domain is sent to settings", async () => {
    const { as, organizationId } = await setup({ pro: true });

    await expect(
      as(ADMIN).mutation(api.support.email.compose.startEmailConversation, {
        ...draft,
        organizationId,
      })
    ).rejects.toThrow("Verify a sending domain");
  });

  test("a Pro organization with a verified domain opens a conversation awaiting the customer", async () => {
    const { as, organizationId, t } = await setup({ pro: true });
    await t.run((ctx) =>
      ctx.db.insert("supportSendingDomains", {
        createdAt: Date.now(),
        domain: "support.acme.dev",
        fromLocalPart: "help",
        lastCheckedAt: Date.now(),
        organizationId,
        records: [],
        resendDomainId: "domain_1",
        status: "verified",
      })
    );

    const conversationId = await as(ADMIN).mutation(
      api.support.email.compose.startEmailConversation,
      { ...draft, organizationId }
    );

    const conversation = await as(ADMIN).query(api.support.conversations.get, {
      id: conversationId,
    });
    expect(conversation).toMatchObject({
      adminUnreadCount: 0,
      emailChannel: { from: "help@support.acme.dev", kind: "full" },
      guestEmail: "lead@example.com",
      status: "awaiting_reply",
      subject: "Your trial",
      userUnreadCount: 1,
    });
    const messages = await as(ADMIN).query(api.support.messages.list, {
      conversationId,
    });
    expect(
      messages.map((message) => [message.senderType, message.body])
    ).toEqual([["admin", draft.body]]);
  });

  test("only the email that opens the conversation goes out without a reply prefix", async () => {
    vi.useFakeTimers();
    const { as, organizationId, t } = await setup({ pro: true });
    await t.run((ctx) =>
      ctx.db.insert("supportSendingDomains", {
        createdAt: Date.now(),
        domain: "support.acme.dev",
        fromLocalPart: "help",
        lastCheckedAt: Date.now(),
        organizationId,
        records: [],
        resendDomainId: "domain_1",
        status: "verified",
      })
    );
    const conversationId = await as(ADMIN).mutation(
      api.support.email.compose.startEmailConversation,
      { ...draft, organizationId }
    );
    const followUpId = await as(ADMIN).mutation(api.support.messages.send, {
      body: "Any update?",
      conversationId,
    });
    const [opening] = await as(ADMIN).query(api.support.messages.list, {
      conversationId,
    });

    for (const messageId of [opening!._id, followUpId]) {
      await t.action(internal.support.email.render.deliverAdminReply, {
        messageId,
      });
    }

    const sentSubjects = await t.run(async (ctx) =>
      (await ctx.db.query("emailSendLog").collect()).map((log) => log.subject)
    );
    expect(sentSubjects).toEqual(["Your trial", "Re: Your trial"]);
  });

  test("a member who is not an admin cannot start one", async () => {
    const { as, organizationId } = await setup({ pro: true });

    await expect(
      as(MEMBER).mutation(api.support.email.compose.startEmailConversation, {
        ...draft,
        organizationId,
      })
    ).rejects.toThrow("Only admins");
  });
});
