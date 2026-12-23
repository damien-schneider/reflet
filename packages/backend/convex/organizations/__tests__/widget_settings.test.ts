/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

const DEFAULT_CONFIG = {
  allowScreenshots: true,
  enabled: true,
  label: null,
  launcher: "icon_text",
  position: "bottom-right",
  showReleaseNotes: true,
  showRoadmap: true,
  whoCanPost: "everyone",
};

async function setup() {
  const t = setupTest({ authUsers: [ADMIN, MEMBER, OUTSIDER] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    for (const [userId, role] of [
      [ADMIN._id, "admin"],
      [MEMBER._id, "member"],
    ] as const) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: orgId,
        role,
        userId,
      });
    }
    return orgId;
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });
  const config = (user = MEMBER) =>
    as(user).query(api.organizations.widget_settings.get, { organizationId });
  return { as, config, organizationId, t };
}

describe("widget settings", () => {
  test("a widget nobody configured does what it always did", async () => {
    const { config } = await setup();
    expect(await config()).toEqual(DEFAULT_CONFIG);
  });

  test("an admin changes what they send and keeps the rest", async () => {
    const { as, config, organizationId } = await setup();
    const admin = as(ADMIN);
    await admin.mutation(api.organizations.widget_settings.update, {
      label: " Ideas ",
      organizationId,
      position: "bottom-left",
      whoCanPost: "signed",
    });
    await admin.mutation(api.organizations.widget_settings.update, {
      allowScreenshots: false,
      organizationId,
    });
    expect(await config()).toEqual({
      ...DEFAULT_CONFIG,
      allowScreenshots: false,
      label: "Ideas",
      position: "bottom-left",
      whoCanPost: "signed",
    });

    await admin.mutation(api.organizations.widget_settings.update, {
      label: "",
      organizationId,
    });
    expect((await config())?.label).toBeNull();
  });

  test("a label has to fit the launcher", async () => {
    const { as, config, organizationId } = await setup();
    await expect(
      as(ADMIN).mutation(api.organizations.widget_settings.update, {
        label: "a".repeat(41),
        organizationId,
      })
    ).rejects.toThrow("Label must be 40 characters or less");
    expect(await config()).toEqual(DEFAULT_CONFIG);
  });

  test("members read it; only admins change it; others get nothing", async () => {
    const { as, config, organizationId, t } = await setup();
    for (const client of [as(MEMBER), as(OUTSIDER), t]) {
      await expect(
        client.mutation(api.organizations.widget_settings.update, {
          enabled: false,
          organizationId,
        })
      ).rejects.toThrow();
    }
    expect(await config()).toEqual(DEFAULT_CONFIG);
    expect(await config(OUTSIDER)).toBeNull();
    expect(
      await t.query(api.organizations.widget_settings.get, { organizationId })
    ).toBeNull();
  });
});
