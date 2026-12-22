/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

const DEFAULT_LOOK = {
  corners: 14,
  cover: "none",
  coverUrl: null,
  font: "instrument_sans",
  headline: "What could we improve?",
  showStats: false,
  spacing: 16,
};

async function setup(overrides: Partial<Doc<"organizations">> = {}) {
  const t = setupTest({ authUsers: [ADMIN, MEMBER, OUTSIDER] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx, overrides);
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
  const upload = (type = "image/png", bytes = 10) =>
    t.run((ctx) =>
      ctx.storage.store(new Blob([new Uint8Array(bytes)], { type }))
    );
  const look = async () => {
    const org = await t.query(api.organizations.queries.get, {
      id: organizationId,
    });
    return org?.portal;
  };
  return { as, look, organizationId, t, upload };
}

describe("portal appearance", () => {
  test("a portal nobody styled has the default look", async () => {
    const { as, look, organizationId } = await setup();
    expect(await look()).toEqual(DEFAULT_LOOK);
    const asMember = await as(MEMBER).query(api.organizations.queries.get, {
      id: organizationId,
    });
    expect(asMember?.portal).toEqual(DEFAULT_LOOK);
  });

  test("an admin on the free plan can change all of it", async () => {
    const { as, look, organizationId } = await setup();
    await as(ADMIN).mutation(api.organizations.portal_settings.update, {
      corners: 0,
      cover: "cream",
      font: "serif",
      headline: "  Tell us what you need  ",
      organizationId,
      showStats: true,
      spacing: 24,
    });
    expect(await look()).toEqual({
      corners: 0,
      cover: "cream",
      coverUrl: null,
      font: "serif",
      headline: "Tell us what you need",
      showStats: true,
      spacing: 24,
    });
  });

  test("saving one thing keeps the others, and an empty headline is the default", async () => {
    const { as, look, organizationId } = await setup({
      portalSettings: { corners: 21, headline: "Ideas" },
    });
    const admin = as(ADMIN);
    await admin.mutation(api.organizations.portal_settings.update, {
      organizationId,
      spacing: 8,
    });
    expect(await look()).toMatchObject({
      corners: 21,
      headline: "Ideas",
      spacing: 8,
    });
    await admin.mutation(api.organizations.portal_settings.update, {
      headline: "   ",
      organizationId,
    });
    expect(await look()).toMatchObject({ headline: DEFAULT_LOOK.headline });
  });

  test.each([
    [{ headline: "a".repeat(81) }, "Header must be 80 characters or less"],
    [{ corners: 25 }, "Corners must be a whole number from 0 to 24"],
    [{ corners: 3.5 }, "Corners must be a whole number from 0 to 24"],
    [{ spacing: 4 }, "Spacing must be a whole number from 8 to 24"],
    [{ cover: "image" as const }, "Upload an image to use as the cover"],
  ])("refuses %o", async (changes, message) => {
    const { as, look, organizationId } = await setup();
    await expect(
      as(ADMIN).mutation(api.organizations.portal_settings.update, {
        ...changes,
        organizationId,
      })
    ).rejects.toThrow(message);
    expect(await look()).toEqual(DEFAULT_LOOK);
  });

  test("members, outsiders and visitors can't change it", async () => {
    const { as, look, organizationId, t } = await setup();
    for (const client of [as(MEMBER), as(OUTSIDER), t]) {
      await expect(
        client.mutation(api.organizations.portal_settings.update, {
          headline: "Mine now",
          organizationId,
        })
      ).rejects.toThrow();
    }
    expect(await look()).toEqual(DEFAULT_LOOK);
  });
});

describe("cover image", () => {
  test("shows up on the portal, and replacing it deletes the old file", async () => {
    const { as, look, organizationId, t, upload } = await setup();
    const first = await upload();
    const admin = as(ADMIN);
    await admin.mutation(api.organizations.portal_settings.update, {
      cover: "image",
      coverStorageId: first,
      organizationId,
    });
    expect(await look()).toMatchObject({
      cover: "image",
      coverUrl: expect.any(String),
    });

    const second = await upload();
    await admin.mutation(api.organizations.portal_settings.update, {
      coverStorageId: second,
      organizationId,
    });
    const files = await t.run(async (ctx) => [
      await ctx.db.system.get(first),
      await ctx.db.system.get(second),
    ]);
    expect(files[0]).toBeNull();
    expect(files[1]).not.toBeNull();
  });

  test("another cover keeps the image for later, without publishing it", async () => {
    const { as, look, organizationId, upload } = await setup();
    const admin = as(ADMIN);
    await admin.mutation(api.organizations.portal_settings.update, {
      cover: "image",
      coverStorageId: await upload(),
      organizationId,
    });
    await admin.mutation(api.organizations.portal_settings.update, {
      cover: "pill",
      organizationId,
    });
    expect(await look()).toMatchObject({ cover: "pill", coverUrl: null });
    const saved = await admin.query(api.organizations.portal_settings.get, {
      organizationId,
    });
    expect(saved?.savedCoverUrl).toEqual(expect.any(String));
  });

  test("removing it deletes the file and falls back to no cover", async () => {
    const { as, look, organizationId, t, upload } = await setup();
    const storageId = await upload();
    const admin = as(ADMIN);
    await admin.mutation(api.organizations.portal_settings.update, {
      cover: "image",
      coverStorageId: storageId,
      organizationId,
    });
    await admin.mutation(api.organizations.portal_settings.update, {
      coverStorageId: null,
      organizationId,
    });
    expect(await look()).toMatchObject({ cover: "none", coverUrl: null });
    expect(await t.run((ctx) => ctx.db.system.get(storageId))).toBeNull();
  });

  test.each([
    ["image/svg+xml", 10, "Covers must be PNG, JPEG, WebP or AVIF images"],
    ["image/png", 5 * 1024 * 1024 + 1, "Covers must be 5 MB or smaller"],
  ])("refuses %s of %i bytes", async (type, bytes, message) => {
    const { as, organizationId, upload } = await setup();
    await expect(
      as(ADMIN).mutation(api.organizations.portal_settings.update, {
        cover: "image",
        coverStorageId: await upload(type, bytes),
        organizationId,
      })
    ).rejects.toThrow(message);
  });

  test("refuses a file another organization already uses", async () => {
    const { as, organizationId, t, upload } = await setup();
    const storageId = await upload();
    await t.run((ctx) =>
      seedOrganization(ctx, {
        portalSettings: { cover: "image", coverStorageId: storageId },
        slug: "other",
      })
    );
    await expect(
      as(ADMIN).mutation(api.organizations.portal_settings.update, {
        coverStorageId: storageId,
        organizationId,
      })
    ).rejects.toThrow("Upload not found");
  });
});

describe("portal_settings.get", () => {
  test("is for members", async () => {
    const { as, organizationId, t } = await setup();
    const args = { organizationId };
    expect(
      await as(MEMBER).query(api.organizations.portal_settings.get, args)
    ).toEqual({ ...DEFAULT_LOOK, savedCoverUrl: null });
    expect(
      await as(OUTSIDER).query(api.organizations.portal_settings.get, args)
    ).toBeNull();
    expect(
      await t.query(api.organizations.portal_settings.get, args)
    ).toBeNull();
  });
});
