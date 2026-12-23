/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import {
  ADMIN,
  GUEST,
  GUEST_CREDENTIAL,
  MEMBER,
  OWNER,
  PUSH,
  setupSupportTeam as setup,
  stubSupportResendKeyForFile,
} from "./team.fixtures";

stubSupportResendKeyForFile();

describe("team notifications for customer messages", () => {
  test("an unassigned conversation notifies every admin and owner, not members", async () => {
    const {
      alertedEmails,
      inAppRecipients,
      openGuestConversation,
      scheduledArgs,
    } = await setup();

    await openGuestConversation();

    expect(await inAppRecipients()).toEqual([ADMIN._id, OWNER._id]);
    expect(
      (await scheduledArgs(PUSH)).map((args) => args.userId).sort()
    ).toEqual([ADMIN._id, OWNER._id]);
    expect(await alertedEmails()).toEqual([ADMIN.email, OWNER.email]);
  });

  test("an admin who writes to support themselves is not told about it", async () => {
    const { alertedEmails, as, inAppRecipients, organizationId } =
      await setup();

    await as(ADMIN).mutation(api.support.conversations.create, {
      initialMessage: "Trying the form",
      organizationId,
    });

    expect(await inAppRecipients()).toEqual([OWNER._id]);
    expect(await alertedEmails()).toEqual([OWNER.email]);
  });

  test("an assigned conversation notifies only the assignee, emailing once per unread burst", async () => {
    const {
      alertedEmails,
      as,
      inAppRecipients,
      openGuestConversation,
      sendAsGuest,
      t,
    } = await setup();
    const conversationId = await openGuestConversation();
    await t.run((ctx) =>
      ctx.db.patch(conversationId, { assignedTo: ADMIN._id })
    );

    await sendAsGuest(conversationId);

    expect(await inAppRecipients()).toEqual([ADMIN._id, ADMIN._id, OWNER._id]);
    expect(await alertedEmails()).toEqual([ADMIN.email, OWNER.email]);

    await as(ADMIN).mutation(api.support.messages.markAsRead, {
      conversationId,
    });
    await sendAsGuest(conversationId);

    expect(await alertedEmails()).toEqual([
      ADMIN.email,
      ADMIN.email,
      OWNER.email,
    ]);
  });

  test("an assignee who is no longer an admin is replaced by the whole team", async () => {
    const {
      alertedEmails,
      inAppRecipients,
      openGuestConversation,
      sendAsGuest,
      t,
    } = await setup();
    const conversationId = await openGuestConversation();
    await t.run((ctx) =>
      ctx.db.patch(conversationId, { assignedTo: MEMBER._id })
    );

    await sendAsGuest(conversationId);

    expect(await inAppRecipients()).toEqual([
      ADMIN._id,
      ADMIN._id,
      OWNER._id,
      OWNER._id,
    ]);
    expect(await alertedEmails()).toEqual([ADMIN.email, OWNER.email]);
  });

  test("turning off inbox emails keeps the in-app notification", async () => {
    const { alertedEmails, inAppRecipients, openGuestConversation, t } =
      await setup();
    await t.run((ctx) =>
      ctx.db.insert("userNotificationPreferences", {
        createdAt: Date.now(),
        emailOnInboxMessage: false,
        notifyOnInvitation: true,
        notifyOnNewComment: true,
        notifyOnNewSupportMessage: true,
        notifyOnStatusChange: true,
        notifyOnVoteMilestone: true,
        pushEnabled: true,
        pushPromptDismissed: false,
        updatedAt: Date.now(),
        userId: OWNER._id,
      })
    );

    await openGuestConversation();

    expect(await inAppRecipients()).toEqual([ADMIN._id, OWNER._id]);
    expect(await alertedEmails()).toEqual([ADMIN.email]);
  });
});

describe("assigning conversations", () => {
  test("a conversation can go to an admin but not to a member who can’t open the inbox", async () => {
    const { as, openGuestConversation, t } = await setup();
    const conversationId = await openGuestConversation();

    await as(OWNER).mutation(api.support.admin.assign, {
      assignedTo: ADMIN._id,
      id: conversationId,
    });
    await expect(
      as(OWNER).mutation(api.support.admin.assign, {
        assignedTo: MEMBER._id,
        id: conversationId,
      })
    ).rejects.toThrow("Only admins answer customers");

    const conversation = await t.run((ctx) => ctx.db.get(conversationId));
    expect(conversation?.assignedTo).toBe(ADMIN._id);
  });
});

describe("admin view of the email channel", () => {
  test("a confirmed guest on a free plan is reached by a notice, which only admins see", async () => {
    const { as, openGuestConversation, organizationId, t } = await setup();
    const conversationId = await openGuestConversation();
    await t.run(async (ctx) => {
      const contact = await ctx.db
        .query("supportContacts")
        .withIndex("by_org_email", (q) =>
          q.eq("organizationId", organizationId).eq("email", GUEST.email)
        )
        .unique();
      if (!contact) {
        throw new Error("Guest contact was not recorded");
      }
      await ctx.db.patch(contact._id, { verifiedAt: Date.now() });
    });

    const adminView = await as(ADMIN).query(api.support.conversations.get, {
      id: conversationId,
    });
    expect(adminView?.emailChannel).toEqual({ kind: "notice" });

    const guestView = await t.query(api.support.conversations.get, {
      credential: GUEST_CREDENTIAL,
      id: conversationId,
    });
    expect(guestView?.emailChannel).toBeUndefined();
  });

  test("messages expose attachments to everyone and email delivery to admins only", async () => {
    const { as, openGuestConversation, t } = await setup();
    const conversationId = await openGuestConversation();
    const replyId = await as(ADMIN).mutation(api.support.messages.send, {
      body: "Looking into it",
      conversationId,
    });
    await t.run(async (ctx) => {
      await ctx.db.patch(replyId, {
        outboundEmail: { reason: "suppressed", status: "skipped" },
      });
      await ctx.db.insert("supportAttachments", {
        contentType: "application/zip",
        conversationId,
        file: { kind: "skipped", reason: "unsupported_type" },
        filename: "logs.zip",
        messageId: replyId,
        size: 2048,
      });
    });

    const adminReply = (
      await as(ADMIN).query(api.support.messages.list, { conversationId })
    ).find((message) => message._id === replyId);
    expect(adminReply?.email).toEqual({
      direction: "skipped",
      reason: "suppressed",
    });

    const guestReply = (
      await t.query(api.support.messages.list, {
        conversationId,
        credential: GUEST_CREDENTIAL,
      })
    ).find((message) => message._id === replyId);
    expect(guestReply?.email).toBeUndefined();
    expect(guestReply?.attachments).toMatchObject([
      {
        contentType: "application/zip",
        filename: "logs.zip",
        size: 2048,
        skipped: "unsupported_type",
        url: null,
      },
    ]);
  });
});
