/// <reference types="vite/client" />

import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { MAX_URL_LENGTH, MAX_USER_AGENT_LENGTH } from "../../shared/constants";
import { ensureThreadToken } from "../../support/thread_tokens";
import { scheduledFunctionNames, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "user_admin", email: "team@acme.test" };
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const VISITOR = { visitorId: "v_visitor", widgetId: "wgt_1" };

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
    await ctx.db.insert("widgets", {
      createdAt: Date.now(),
      isActive: true,
      name: "Support",
      organizationId: orgId,
      updatedAt: Date.now(),
      widgetId: VISITOR.widgetId,
    });
    return orgId;
  });
  const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  return { admin, organizationId, t };
};

describe("what the chat shows about the workspace", () => {
  test("carries its name and its logo", async () => {
    const { organizationId, t } = await setup();
    const logo = "https://files.example.com/acme.png";
    await t.run(async (ctx) => {
      await ctx.db.patch(organizationId, { logo });
      const widget = await ctx.db.query("widgets").first();
      if (!widget) {
        throw new Error("The chat is missing");
      }
      await ctx.db.insert("widgetSettings", {
        autoOpen: false,
        position: "bottom-right",
        primaryColor: "#59724b",
        showLauncher: true,
        welcomeMessage: "Hi there",
        widgetId: widget._id,
        zIndex: 9999,
      });
    });

    expect(
      await t.query(api.widget.public.getConfig, { widgetId: VISITOR.widgetId })
    ).toMatchObject({ organizationLogo: logo, organizationName: "Acme" });
  });
});

describe("widget conversations", () => {
  test("opening the widget creates nothing until the first message", async () => {
    const { t } = await setup();

    expect(
      await t.query(api.widget.public.getConversation, VISITOR)
    ).toBeNull();
    expect(await t.query(api.widget.public.listMessages, VISITOR)).toEqual([]);
  });

  test("the first message opens a guest conversation the inbox can list", async () => {
    const { admin, organizationId, t } = await setup();

    const { conversationId } = await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "  Checkout   fails  ",
    });

    const conversation = await t.run((ctx) => ctx.db.get(conversationId));
    expect(conversation?.guestId).toMatch(UUID_PATTERN);
    expect(conversation?.userId).toBe(`guest:${conversation?.guestId}`);
    expect(conversation?.lastMessagePreview).toBe("Checkout fails");

    const inbox = await admin.query(api.support.admin.list, {
      organizationId,
    });
    expect(inbox.map((row) => row._id)).toEqual([conversationId]);

    const messages = await t.query(api.widget.public.listMessages, VISITOR);
    expect(messages).toMatchObject([
      { body: "Checkout   fails", isOwnMessage: true, senderType: "user" },
    ]);
  });

  test("a message on a closed conversation reopens it in the same thread", async () => {
    const { t } = await setup();
    const { conversationId } = await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "First",
    });
    await t.run((ctx) => ctx.db.patch(conversationId, { status: "closed" }));

    const second = await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "Still broken",
    });

    expect(second.conversationId).toBe(conversationId);
    const conversation = await t.run((ctx) => ctx.db.get(conversationId));
    expect(conversation).toMatchObject({ adminUnreadCount: 2, status: "open" });
  });

  test("clips oversized page metadata instead of rejecting the visitor", async () => {
    const { t } = await setup();
    const longUrl = `https://acme.test/?q=${"x".repeat(MAX_URL_LENGTH)}`;

    await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "Hello",
      metadata: {
        referrer: longUrl,
        url: longUrl,
        userAgent: "u".repeat(MAX_USER_AGENT_LENGTH + 1),
      },
    });

    const stored = await t.run((ctx) =>
      ctx.db.query("widgetConversations").unique()
    );
    expect(stored?.metadata?.url).toHaveLength(MAX_URL_LENGTH);
    expect(stored?.metadata?.referrer).toHaveLength(MAX_URL_LENGTH);
    expect(stored?.metadata?.userAgent).toHaveLength(MAX_USER_AGENT_LENGTH);
  });

  test("a visitor email is stored on the conversation and asked for confirmation", async () => {
    const { t } = await setup();
    const { conversationId } = await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "Hello",
    });

    expect(
      await t.mutation(api.widget.public.setEmail, {
        ...VISITOR,
        email: " jane@example.com ",
      })
    ).toEqual({ confirmationRequired: true });

    expect(await t.query(api.widget.public.getConversation, VISITOR)).toEqual({
      conversationId,
      guestEmail: "jane@example.com",
    });
    expect(await t.run((ctx) => scheduledFunctionNames(ctx))).toContain(
      "support/email/render:sendContactConfirmation"
    );
  });

  test("a new address is told about the next reply, whatever the old one got", async () => {
    const { t } = await setup();
    const { conversationId } = await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "Hello",
    });
    const setEmail = (email: string) =>
      t.mutation(api.widget.public.setEmail, { ...VISITOR, email });
    const noticeSentAt = () =>
      t.run(
        async (ctx) =>
          (await ctx.db.get(conversationId))?.customerNoticeSentAt ?? null
      );
    await setEmail("jnae@example.com");
    await t.run((ctx) =>
      ctx.db.patch(conversationId, { customerNoticeSentAt: Date.now() })
    );

    await setEmail("jnae@example.com");
    expect(await noticeSentAt()).not.toBeNull();
    await setEmail("jane@example.com");
    expect(await noticeSentAt()).toBeNull();
  });

  test("a link sent to a mistyped address stops working once it is corrected", async () => {
    const { t } = await setup();
    const { conversationId } = await t.mutation(api.widget.public.sendMessage, {
      ...VISITOR,
      body: "Hello",
    });
    const setEmail = (email: string) =>
      t.mutation(api.widget.public.setEmail, { ...VISITOR, email });
    await setEmail("jnae@example.com");
    const token = await t.run((ctx) => ensureThreadToken(ctx, conversationId));
    const link = () => t.query(api.support.thread_links.resolve, { token });

    await setEmail("jnae@example.com");
    expect(await link()).not.toBeNull();
    await setEmail("jane@example.com");
    expect(await link()).toBeNull();
  });

  test("an already confirmed visitor email needs no confirmation", async () => {
    const { organizationId, t } = await setup();
    await t.mutation(api.widget.public.sendMessage, { ...VISITOR, body: "Hi" });
    await t.run((ctx) =>
      ctx.db.insert("supportContacts", {
        createdAt: Date.now(),
        email: "jane@example.com",
        organizationId,
        verifiedAt: Date.now(),
      })
    );

    expect(
      await t.mutation(api.widget.public.setEmail, {
        ...VISITOR,
        email: "Jane@Example.com",
      })
    ).toEqual({ confirmationRequired: false });
  });

  test("a visitor cannot keep switching the email on one conversation", async () => {
    const { t } = await setup();
    await t.mutation(api.widget.public.sendMessage, { ...VISITOR, body: "Hi" });

    for (let attempt = 0; attempt < 5; attempt++) {
      await t.mutation(api.widget.public.setEmail, {
        ...VISITOR,
        email: `target${attempt}@example.com`,
      });
    }

    await expect(
      t.mutation(api.widget.public.setEmail, {
        ...VISITOR,
        email: "target5@example.com",
      })
    ).rejects.toThrow(/RateLimited/);
  });

  test("an invalid visitor email is refused with a readable message", async () => {
    const { t } = await setup();
    await t.mutation(api.widget.public.sendMessage, { ...VISITOR, body: "Hi" });

    await expect(
      t.mutation(api.widget.public.setEmail, { ...VISITOR, email: "nope" })
    ).rejects.toThrow("Enter a valid email address.");
  });

  test("a visitor cannot start a chat while support is turned off", async () => {
    const { organizationId, t } = await setup();
    await t.run((ctx) =>
      ctx.db.patch(organizationId, { supportEnabled: false })
    );

    await expect(
      t.mutation(api.widget.public.sendMessage, { ...VISITOR, body: "Hi" })
    ).rejects.toThrow("Live chat is turned off");
    expect(
      await t.run((ctx) => ctx.db.query("supportConversations").collect())
    ).toEqual([]);
  });
});
