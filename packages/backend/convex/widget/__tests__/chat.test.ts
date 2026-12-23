/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import {
  ADMIN,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";

stubSupportResendKeyForFile();

const VISITOR = { visitorId: "v_visitor", widgetId: "wgt_chat" };
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const setup = async (options?: Parameters<typeof setupSupportTeam>[0]) => {
  const team = await setupSupportTeam(options);
  await team.t.run((ctx) =>
    ctx.db.insert("widgets", {
      createdAt: Date.now(),
      isActive: true,
      name: "Chat",
      organizationId: team.organizationId,
      updatedAt: Date.now(),
      widgetId: VISITOR.widgetId,
    })
  );
  const write = (body: string, url?: string) =>
    team.t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body,
      metadata: url ? { url } : undefined,
    });
  return { ...team, write };
};

describe("chat messages", () => {
  test("name the teammate who answered, without their email or id", async () => {
    const { reply, t, write } = await setup();
    const { conversationId } = await write("Hello");
    await reply(conversationId, "Hi there");

    const messages = await t.query(api.widget.public.listMessages, VISITOR);
    expect(messages).toMatchObject([
      { body: "Hello", isOwnMessage: true },
      {
        body: "Hi there",
        isOwnMessage: false,
        senderAvatar: ADMIN.image,
        senderName: ADMIN.name,
      },
    ]);
    expect(messages[0]?.senderName).toBeUndefined();
    expect(JSON.stringify(messages)).not.toContain(ADMIN.email);
    expect(JSON.stringify(messages)).not.toContain(ADMIN._id);
  });

  test("never show the address of a teammate whose account has no other name", async () => {
    const { reply, t, write } = await setup({ adminName: ADMIN.email });
    const { conversationId } = await write("Hello");
    const messageId = await reply(conversationId, "Hi there");

    const messages = await t.query(api.widget.public.listMessages, VISITOR);
    expect(JSON.stringify(messages)).not.toContain(ADMIN.email);
    const email = await t.query(
      internal.support.email.outbound.getDeliveryContext,
      { messageId }
    );
    expect(email?.authorName).toBeUndefined();
  });

  test("store a visitor’s language and time zone, cut to a sane length", async () => {
    const { as, organizationId, t } = await setup();
    await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "Bonjour",
      metadata: { language: "fr-FR", timeZone: "x".repeat(500) },
    });
    const [row] = await as(ADMIN).query(api.support.admin.list, {
      organizationId,
    });
    expect(row?.visitor).toMatchObject({
      language: "fr-FR",
      timeZone: "x".repeat(64),
    });
  });

  test("remember the page each one was written on, for the team only", async () => {
    const { as, t, write } = await setup();
    const { conversationId } = await write("First", "https://acme.test/a");
    await write("Second", "https://acme.test/b");

    const teamView = await as(ADMIN).query(api.support.messages.list, {
      conversationId,
    });
    expect(teamView.map((message) => message.pageUrl)).toEqual([
      "https://acme.test/a",
      "https://acme.test/b",
    ]);
    const visitorView = await t.query(api.widget.public.listMessages, VISITOR);
    expect(JSON.stringify(visitorView)).not.toContain("acme.test/a");
  });

  test("can carry a file the visitor uploaded", async () => {
    const { t } = await setup();
    expect(
      await t.mutation(api.widget.uploads.generateUploadUrl, VISITOR)
    ).toEqual(expect.any(String));
    const storageId = await t.run((ctx) =>
      ctx.storage.store(new Blob([PNG_BYTES], { type: "image/png" }))
    );

    await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      attachments: [{ filename: "bug.png", storageId }],
      body: "",
    });

    const [message] = await t.query(api.widget.public.listMessages, VISITOR);
    expect(message?.attachments).toMatchObject([
      {
        contentType: "image/png",
        filename: "bug.png",
        url: expect.any(String),
      },
    ]);
  });

  test("reading them does not count as activity", async () => {
    const { readConversation, reply, t, write } = await setup();
    const { conversationId } = await write("Hello");
    await reply(conversationId);
    await t.run((ctx) => ctx.db.patch(conversationId, { updatedAt: 1000 }));

    await t.mutation(api.widget.public.markMessagesAsRead, VISITOR);

    expect(await readConversation(conversationId)).toMatchObject({
      updatedAt: 1000,
      userUnreadCount: 0,
    });
  });
});

describe("chat panel", () => {
  test("shows the team the admin chose, only while chat is on", async () => {
    const { as, organizationId, t } = await setup();
    await as(ADMIN).mutation(api.support.profile.mutations.update, {
      hoursText: "Weekdays",
      organizationId,
      shownMemberIds: [ADMIN._id],
    });
    const team = () =>
      t.query(api.widget.team.get, { widgetId: VISITOR.widgetId });
    expect(await team()).toEqual({
      hoursText: "Weekdays",
      members: [{ image: ADMIN.image, name: ADMIN.name }],
    });

    await t.run((ctx) =>
      ctx.db.patch(organizationId, { supportEnabled: false })
    );
    expect(await team()).toBeNull();
    await expect(
      t.mutation(api.widget.uploads.generateUploadUrl, VISITOR)
    ).rejects.toThrow("turned off");
  });
});
