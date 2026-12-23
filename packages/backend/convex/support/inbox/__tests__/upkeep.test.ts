/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import {
  ADMIN,
  CUSTOMER,
  GUEST,
  GUEST_CREDENTIAL,
  MEMBER,
  OUTSIDER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../__tests__/team.fixtures";
import { ensureThreadToken } from "../../thread_tokens";

stubSupportResendKeyForFile();

const DELIVER_REPLY = "support/email/render:deliverAdminReply";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("read state", () => {
  test("reading is not activity: it clears the count and leaves the date alone", async () => {
    const team = await setupSupportTeam();
    const id = await team.openGuestConversation();
    const before = await team.readConversation(id);
    vi.advanceTimersByTime(60_000);

    await team.as(ADMIN).mutation(api.support.messages.markAsRead, {
      conversationId: id,
    });

    const after = await team.readConversation(id);
    expect(after.adminUnreadCount).toBe(0);
    expect(after.updatedAt).toBe(before.updatedAt);
    const [message] = await team
      .as(ADMIN)
      .query(api.support.messages.list, { conversationId: id });
    expect(message?.isRead).toBe(true);
  });

  test("the customer reading a reply leaves the team’s count alone", async () => {
    const team = await setupSupportTeam();
    const id = await team.openGuestConversation();
    await team.reply(id);

    await team.t.mutation(api.support.messages.markAsRead, {
      conversationId: id,
      credential: GUEST_CREDENTIAL,
    });

    expect(await team.readConversation(id)).toMatchObject({
      adminUnreadCount: 1,
      userUnreadCount: 0,
    });
  });

  test("an admin can mark a conversation unread again, from the last customer message", async () => {
    const team = await setupSupportTeam();
    const id = await team.openGuestConversation();
    await team.sendAsGuest(id);
    const admin = team.as(ADMIN);
    await admin.mutation(api.support.messages.markAsRead, {
      conversationId: id,
    });

    await admin.mutation(api.support.inbox.read_state.markUnread, {
      conversationId: id,
    });
    await admin.mutation(api.support.inbox.read_state.markUnread, {
      conversationId: id,
    });

    expect((await team.readConversation(id)).adminUnreadCount).toBe(1);
    const messages = await admin.query(api.support.messages.list, {
      conversationId: id,
    });
    expect(messages.map((message) => message.isRead)).toEqual([true, false]);
  });

  test("only admins of the workspace can mark unread", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    for (const user of [MEMBER, OUTSIDER, CUSTOMER]) {
      await expect(
        team.as(user).mutation(api.support.inbox.read_state.markUnread, {
          conversationId,
        })
      ).rejects.toThrow();
    }
  });
});

describe("fixing a guest’s address", () => {
  const changeAs = (
    team: Awaited<ReturnType<typeof setupSupportTeam>>,
    user: { _id: string },
    change: { conversationId: Id<"supportConversations">; email: string }
  ) =>
    team.as(user).mutation(api.support.inbox.contact.changeGuestEmail, change);

  test("stores it normalised, unconfirmed, and tries the undelivered reply again", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const messageId = await team.reply(conversationId);
    await team.t.run((ctx) =>
      ctx.db.patch(messageId, {
        outboundEmail: { reason: "suppressed", status: "skipped" },
      })
    );
    const before = (await team.scheduledArgs(DELIVER_REPLY)).length;

    expect(
      await changeAs(team, ADMIN, {
        conversationId,
        email: " Right@Example.com ",
      })
    ).toEqual({ confirmationRequired: true, retriesLastReply: true });

    expect((await team.readConversation(conversationId)).guestEmail).toBe(
      "right@example.com"
    );
    const contacts = await team.t.run((ctx) =>
      ctx.db.query("supportContacts").collect()
    );
    const changed = contacts.find(({ email }) => email === "right@example.com");
    expect(changed?.verifiedAt).toBeUndefined();
    expect(await team.scheduledArgs(DELIVER_REPLY)).toHaveLength(before + 1);
  });

  test("ends the link that was sent to the old address", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const linkFor = () =>
      team.t.run((ctx) => ensureThreadToken(ctx, conversationId));
    const oldToken = await linkFor();
    const opens = async (token: string) =>
      (await team.t.query(api.support.thread_links.resolve, { token })) !==
      null;

    await changeAs(team, ADMIN, { conversationId, email: GUEST.email });
    expect(await opens(oldToken)).toBe(true);

    await changeAs(team, ADMIN, { conversationId, email: "new@example.com" });
    expect(await opens(oldToken)).toBe(false);
    expect(await opens(await linkFor())).toBe(true);
  });

  test("leaves a customer with an account to their own email", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    await expect(
      changeAs(team, ADMIN, { conversationId, email: "x@example.com" })
    ).rejects.toThrow("has an account");
  });

  test("refuses bad addresses, repeated changes and anyone but an admin", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    await expect(
      changeAs(team, ADMIN, { conversationId, email: "nope" })
    ).rejects.toThrow("Enter a valid email address.");
    for (const user of [MEMBER, OUTSIDER, CUSTOMER]) {
      await expect(
        changeAs(team, user, { conversationId, email: "x@example.com" })
      ).rejects.toThrow();
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      await changeAs(team, ADMIN, {
        conversationId,
        email: `x${attempt}@example.com`,
      });
    }
    await expect(
      changeAs(team, ADMIN, { conversationId, email: "x9@example.com" })
    ).rejects.toThrow(/RateLimited/);
  });
});

describe("backfill of conversation dates", () => {
  test("fills what is missing once and changes nothing on a second run", async () => {
    const team = await setupSupportTeam();
    const answered = await team.openGuestConversation();
    await team.reply(answered);
    const reply = await team.readConversation(answered);
    await team.t.run((ctx) =>
      ctx.db.patch(answered, {
        closedAt: undefined,
        firstRepliedAt: undefined,
        guestEmail: "Guest@Example.com",
        status: "closed",
      })
    );
    const unanswered = await team.openCustomerConversation();

    const run = () =>
      team.t.mutation(
        internal.support.inbox.backfill.fillConversationFields,
        {}
      );
    await run();
    const filled = await team.readConversation(answered);
    expect(filled).toMatchObject({
      closedAt: filled.updatedAt,
      firstRepliedAt: reply.firstRepliedAt,
      guestEmail: GUEST.email,
    });
    const untouched = await team.readConversation(unanswered);
    expect(untouched.closedAt).toBeUndefined();
    expect(untouched.firstRepliedAt).toBeUndefined();

    await run();
    expect(await team.readConversation(answered)).toEqual(filled);
  });
});
