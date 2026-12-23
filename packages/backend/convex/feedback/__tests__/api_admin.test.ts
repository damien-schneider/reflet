/// <reference types="vite/client" />
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const OWNER = { _id: "user_owner", email: "owner@example.com" };
const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

async function setup() {
  const t = setupTest({ authUsers: [OWNER, ADMIN, MEMBER, OUTSIDER] });
  const { organizationId, otherOrganizationId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    const otherId = await seedOrganization(ctx, { slug: "other" });
    for (const [userId, role, id] of [
      [OWNER._id, "owner", orgId],
      [ADMIN._id, "admin", orgId],
      [MEMBER._id, "member", orgId],
      [OUTSIDER._id, "owner", otherId],
    ] as const) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: id,
        role,
        userId,
      });
    }
    return { organizationId: orgId, otherOrganizationId: otherId };
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });
  const seedKey = (overrides: Partial<Doc<"organizationApiKeys">> = {}) =>
    t.run((ctx) =>
      ctx.db.insert("organizationApiKeys", {
        createdAt: 1000,
        isActive: true,
        name: "Website",
        organizationId,
        publicKey: "fb_pub_website",
        secretKeyHash: "hash",
        ...overrides,
      })
    );
  const keys = (user = ADMIN) =>
    as(user).query(api.feedback.api_admin.getApiKeys, { organizationId });
  return { as, keys, organizationId, otherOrganizationId, seedKey, t };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("getApiKeys", () => {
  test("says where each key comes from, also for keys older than the field", async () => {
    const { as, keys, organizationId, seedKey } = await setup();
    await seedKey();
    await seedKey({ name: "CLI", publicKey: "fb_pub_cli" });
    await as(ADMIN).mutation(api.feedback.api_admin.generateApiKeys, {
      name: "Laptop",
      organizationId,
      source: "cli",
    });

    const listed = await keys();
    expect(listed.map(({ name, source }) => [name, source])).toEqual([
      ["Website", "dashboard"],
      ["CLI", "cli"],
      ["Laptop", "cli"],
    ]);
    expect(listed[0]).toMatchObject({
      deactivatedAt: null,
      secretCreatedAt: 1000,
    });
  });

  test("the key the widget asked for is marked as the widget’s", async () => {
    const { as, keys, organizationId } = await setup();
    const publicKey = await as(ADMIN).mutation(
      api.feedback.api_admin.ensurePublicKey,
      { organizationId }
    );
    expect(await keys()).toMatchObject([{ publicKey, source: "widget" }]);
  });

  test("only the owner can delete, and is told so", async () => {
    const { keys, seedKey } = await setup();
    await seedKey();
    expect((await keys(OWNER))[0]?.canDelete).toBe(true);
    expect((await keys(ADMIN))[0]?.canDelete).toBe(false);
  });

  test("members, outsiders and visitors get nothing", async () => {
    const { keys, organizationId, seedKey, t } = await setup();
    await seedKey();
    expect(await keys(MEMBER)).toEqual([]);
    expect(await keys(OUTSIDER)).toEqual([]);
    expect(
      await t.query(api.feedback.api_admin.getApiKeys, { organizationId })
    ).toEqual([]);
  });

  test("never returns the secret or its hash", async () => {
    const { keys, seedKey } = await setup();
    await seedKey();
    expect(JSON.stringify(await keys(OWNER))).not.toContain("hash");
  });
});

describe("changing a key", () => {
  test("remembers when it was turned off, and forgets it when back on", async () => {
    vi.useFakeTimers({ now: 5000, toFake: ["Date"] });
    const { as, keys, organizationId, seedKey } = await setup();
    const apiKeyId = await seedKey();
    const setActive = (isActive: boolean) =>
      as(ADMIN).mutation(api.feedback.api_admin.updateApiKeySettings, {
        apiKeyId,
        isActive,
        organizationId,
      });

    await setActive(false);
    const deactivatedAt = (await keys())[0]?.deactivatedAt;
    expect(deactivatedAt).toBeGreaterThanOrEqual(5000);

    vi.setSystemTime(50_000);
    await setActive(false);
    expect((await keys())[0]?.deactivatedAt).toBe(deactivatedAt);

    await setActive(true);
    expect(await keys()).toMatchObject([
      { deactivatedAt: null, isActive: true },
    ]);
  });

  test("a new secret gets its own date", async () => {
    const { as, keys, organizationId, seedKey } = await setup();
    const apiKeyId = await seedKey();
    const { secretKey } = await as(ADMIN).mutation(
      api.feedback.api_admin.regenerateSecretKey,
      { apiKeyId, organizationId }
    );
    expect(secretKey).toMatch(/^fb_sec_/);
    const [key] = await keys();
    expect(key?.createdAt).toBe(1000);
    expect(key?.secretCreatedAt).toBeGreaterThan(1000);
  });

  test("keeps the settings that were not sent", async () => {
    const { as, keys, organizationId, seedKey } = await setup();
    const apiKeyId = await seedKey({ allowedDomains: ["acme.com"] });
    await as(ADMIN).mutation(api.feedback.api_admin.updateApiKeySettings, {
      apiKeyId,
      name: "Marketing site",
      organizationId,
    });
    expect(await keys()).toMatchObject([
      { allowedDomains: ["acme.com"], isActive: true, name: "Marketing site" },
    ]);
  });

  test("only the owner deletes", async () => {
    const { as, keys, organizationId, seedKey } = await setup();
    const apiKeyId = await seedKey();
    await expect(
      as(ADMIN).mutation(api.feedback.api_admin.deleteApiKey, {
        apiKeyId,
        organizationId,
      })
    ).rejects.toThrow("Only the owner can delete API keys");
    await as(OWNER).mutation(api.feedback.api_admin.deleteApiKey, {
      apiKeyId,
      organizationId,
    });
    expect(await keys(OWNER)).toEqual([]);
  });
});

describe("access", () => {
  const attempts = (
    client: Pick<ReturnType<typeof setupTest>, "mutation">,
    ids: {
      apiKeyId: Id<"organizationApiKeys">;
      organizationId: Id<"organizations">;
    }
  ) => [
    () =>
      client.mutation(api.feedback.api_admin.generateApiKeys, {
        name: "Mine",
        organizationId: ids.organizationId,
      }),
    () =>
      client.mutation(api.feedback.api_admin.ensurePublicKey, {
        organizationId: ids.organizationId,
      }),
    () => client.mutation(api.feedback.api_admin.regenerateSecretKey, ids),
    () =>
      client.mutation(api.feedback.api_admin.updateApiKeySettings, {
        ...ids,
        isActive: false,
      }),
    () => client.mutation(api.feedback.api_admin.deleteApiKey, ids),
  ];

  test("members and outsiders can’t manage keys", async () => {
    const { as, keys, organizationId, seedKey } = await setup();
    const apiKeyId = await seedKey();
    for (const user of [MEMBER, OUTSIDER]) {
      for (const attempt of attempts(as(user), { apiKeyId, organizationId })) {
        await expect(attempt()).rejects.toThrow();
      }
    }
    expect(await keys()).toMatchObject([{ isActive: true }]);
  });

  test("an admin can’t reach another organization’s key through their own", async () => {
    const { as, keys, otherOrganizationId, seedKey } = await setup();
    const apiKeyId = await seedKey();
    const ids = { apiKeyId, organizationId: otherOrganizationId };
    for (const attempt of attempts(as(OUTSIDER), ids).slice(2)) {
      await expect(attempt()).rejects.toThrow("This key no longer exists");
    }
    expect(await keys()).toHaveLength(1);
  });
});
