/// <reference types="vite/client" />

import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const OWNER = { _id: "user_owner", email: "owner@acme.test" };
const MEMBER = { _id: "user_member", email: "member@acme.test" };

const setup = async () => {
  const t = setupTest({ authUsers: [OWNER, MEMBER] });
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
