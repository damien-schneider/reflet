/// <reference types="vite/client" />

import { describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const OWNER = { _id: "user_owner", email: "owner@acme.test" };
const MEMBER = { _id: "user_member", email: "member@acme.test" };

const setup = async (options: { maxDocumentsRead?: number } = {}) => {
  const t = setupTest({ ...options, authUsers: [OWNER, MEMBER] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx, {
      primaryColor: "#123456",
      supportEnabled: true,
    });
    for (const [user, role] of [
      [OWNER, "owner"],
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
  const owner = t.withIdentity({ sessionId: OWNER._id, subject: OWNER._id });
  const member = t.withIdentity({ sessionId: MEMBER._id, subject: MEMBER._id });
  const { id, widgetId } = await owner.mutation(api.widget.admin.create, {
    name: "Main site",
    organizationId,
  });
  return { id, member, organizationId, owner, t, widgetId };
};

describe("live chat settings", () => {
  test("every saved setting is what the embedded widget loads", async () => {
    const { id, owner, t, widgetId } = await setup();

    await owner.mutation(api.widget.admin_settings.updateSettings, {
      autoOpen: true,
      greetingMessage: "  Replies within a day  ",
      position: "bottom-left",
      primaryColor: "#ff8800",
      showLauncher: false,
      welcomeMessage: "  Need help?  ",
      widgetId: id,
      zIndex: 50,
    });

    expect(
      await t.query(api.widget.public.getConfig, { widgetId })
    ).toMatchObject({
      autoOpen: true,
      greetingMessage: "Replies within a day",
      position: "bottom-left",
      primaryColor: "#ff8800",
      showLauncher: false,
      welcomeMessage: "Need help?",
      zIndex: 50,
    });
  });

  test("clearing the subtitle removes it from the widget", async () => {
    const { id, owner, t, widgetId } = await setup();

    await owner.mutation(api.widget.admin_settings.updateSettings, {
      greetingMessage: "   ",
      widgetId: id,
    });

    const config = await t.query(api.widget.public.getConfig, { widgetId });
    expect(config?.greetingMessage).toBeUndefined();
    expect(config?.welcomeMessage).toBe("Hi there! How can we help you?");
  });

  test("a color that is not a hex value never reaches the widget stylesheet", async () => {
    const { id, owner, t, widgetId } = await setup();

    await expect(
      owner.mutation(api.widget.admin_settings.updateSettings, {
        primaryColor: "red; } * { display: none",
        widgetId: id,
      })
    ).rejects.toThrow("hex value");

    const config = await t.query(api.widget.public.getConfig, { widgetId });
    expect(config?.primaryColor).toBe("#123456");
  });

  test("a z-index CSS would ignore is refused", async () => {
    const { id, owner } = await setup();

    await expect(
      owner.mutation(api.widget.admin_settings.updateSettings, {
        widgetId: id,
        zIndex: 2_147_483_648,
      })
    ).rejects.toThrow("Z-index");
  });

  test("an empty welcome message is refused", async () => {
    const { id, owner } = await setup();

    await expect(
      owner.mutation(api.widget.admin_settings.updateSettings, {
        welcomeMessage: " ",
        widgetId: id,
      })
    ).rejects.toThrow("welcome message");
  });

  test("a deactivated chat serves no config to the embed", async () => {
    const { id, owner, t, widgetId } = await setup();

    await owner.mutation(api.widget.admin.update, {
      isActive: false,
      widgetId: id,
    });

    expect(await t.query(api.widget.public.getConfig, { widgetId })).toBeNull();
  });

  test("turning support off hides the chat from the embed", async () => {
    const { organizationId, t, widgetId } = await setup();
    await t.run((ctx) =>
      ctx.db.patch(organizationId, { supportEnabled: false })
    );

    expect(await t.query(api.widget.public.getConfig, { widgetId })).toBeNull();
  });

  test("a member cannot change the chat settings", async () => {
    const { id, member } = await setup();

    await expect(
      member.mutation(api.widget.admin_settings.updateSettings, {
        showLauncher: false,
        widgetId: id,
      })
    ).rejects.toThrow("Only admins");
  });
});

describe("a chat with many conversations", () => {
  const setupBusyChat = async (count: number, maxDocumentsRead: number) => {
    const chat = await setup({ maxDocumentsRead });
    await chat.t.run(async (ctx) => {
      const conversationId = await ctx.db.insert("supportConversations", {
        adminUnreadCount: 0,
        createdAt: 1,
        lastMessageAt: 1,
        organizationId: chat.organizationId,
        status: "open",
        updatedAt: 1,
        userId: "visitor",
        userUnreadCount: 0,
      });
      for (let index = 0; index < count; index++) {
        await ctx.db.insert("widgetConversations", {
          conversationId,
          createdAt: 1,
          lastSeenAt: 1,
          visitorId: `visitor-${index}`,
          widgetId: chat.id,
        });
      }
    });
    const listed = async () => {
      const [first] = await chat.owner.query(api.widget.admin.list, {
        organizationId: chat.organizationId,
      });
      return first;
    };
    return { ...chat, listed };
  };

  test("is counted up to a thousand", async () => {
    const few = await setupBusyChat(3, 100);
    expect(await few.listed()).toMatchObject({
      conversationCount: 3,
      hasMoreConversations: false,
    });

    const many = await setupBusyChat(1500, 1100);
    expect(await many.listed()).toMatchObject({
      conversationCount: 1000,
      hasMoreConversations: true,
    });
  });

  test("is deleted at once, its conversations in batches", async () => {
    vi.useFakeTimers();
    const { id, listed, owner, t } = await setupBusyChat(700, 500);

    await owner.mutation(api.widget.admin_settings.remove, { widgetId: id });
    expect(await listed()).toBeUndefined();
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(
      await t.run((ctx) => ctx.db.query("widgetConversations").first())
    ).toBeNull();
    expect(
      await t.run((ctx) => ctx.db.query("supportConversations").collect())
    ).toHaveLength(1);
    vi.useRealTimers();
  });
});
