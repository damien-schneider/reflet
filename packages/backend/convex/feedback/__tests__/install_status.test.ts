/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };
const PUBLIC_KEY = "fb_pub_install";
const MINUTE_MS = 60_000;

async function setup(key: Partial<Doc<"organizationApiKeys">> = {}) {
  const t = setupTest({ authUsers: [MEMBER, OUTSIDER] });
  const { apiKeyId, organizationId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "member",
      userId: MEMBER._id,
    });
    const keyId = await ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "Widget",
      organizationId: orgId,
      publicKey: PUBLIC_KEY,
      secretKeyHash: "c".repeat(64),
      ...key,
    });
    return { apiKeyId: keyId, organizationId: orgId };
  });
  const status = (user = MEMBER) =>
    t
      .withIdentity({ sessionId: user._id, subject: user._id })
      .query(api.feedback.install_status.get, { organizationId });
  const callFrom = (origin: string, path = "/api/v1/widget/config") =>
    t.fetch(path, {
      headers: { Authorization: `Bearer ${PUBLIC_KEY}`, Origin: origin },
    });
  const hosts = () =>
    t.run((ctx) => ctx.db.query("feedbackInstallHosts").collect());
  return { apiKeyId, callFrom, hosts, organizationId, status, t };
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-06-01T10:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("install status", () => {
  test("nothing installed yet", async () => {
    const { status } = await setup({ allowedDomains: ["app.acme.com"] });
    expect(await status()).toEqual({
      expectedHost: "app.acme.com",
      firstReport: null,
      lastSeen: null,
      publicKeyActive: true,
      refusedHost: null,
    });
  });

  test("says which site called last, and with which SDK", async () => {
    const { callFrom, status } = await setup();
    await callFrom("https://staging.acme.com");
    vi.advanceTimersByTime(MINUTE_MS);
    await callFrom(
      "https://App.Acme.com",
      "/api/v1/widget/config?sdkVersion=0.4.1"
    );
    expect((await status())?.lastSeen).toEqual({
      at: Date.now(),
      host: "app.acme.com",
      sdkVersion: "0.4.1",
    });
  });

  test("writes a site at most once an hour", async () => {
    const { callFrom, hosts } = await setup();
    await callFrom("https://app.acme.com");
    const [first] = await hosts();
    vi.advanceTimersByTime(59 * MINUTE_MS);
    await callFrom("https://app.acme.com");
    expect(await hosts()).toEqual([first]);
    vi.advanceTimersByTime(MINUTE_MS);
    await callFrom("https://app.acme.com");
    expect((await hosts()).map((row) => row.lastSeenAt)).toEqual([Date.now()]);
  });

  test("a made-up origin can't grow the list without end", async () => {
    const { callFrom, hosts, status } = await setup();
    for (let i = 0; i < 60; i++) {
      vi.advanceTimersByTime(1000);
      await callFrom(`https://site-${i}.test`);
    }
    expect(await hosts()).toHaveLength(50);
    expect((await status())?.lastSeen?.host).toBe("site-59.test");
  });

  test("names a refused site until a key allows it", async () => {
    const { apiKeyId, callFrom, status, t } = await setup({
      allowedDomains: ["app.acme.com"],
    });
    const response = await callFrom("https://app.acme.dev");
    expect(response.status).toBe(403);
    expect(await status()).toMatchObject({
      lastSeen: null,
      refusedHost: { at: Date.now(), host: "app.acme.dev" },
    });
    await t.run((ctx) =>
      ctx.db.patch(apiKeyId, {
        allowedDomains: ["app.acme.com", "app.acme.dev"],
      })
    );
    expect((await status())?.refusedHost).toBeNull();
  });

  test("shows the first report that came from a site", async () => {
    const { status, t } = await setup();
    const send = (body: Record<string, unknown>) =>
      t.fetch("/api/v1/feedback/create", {
        body: JSON.stringify(body),
        headers: { Authorization: `Bearer ${PUBLIC_KEY}` },
        method: "POST",
      });
    await send({ description: "From a script", title: "No page" });
    await send({
      context: { sdkVersion: "0.4.1", url: "https://app.acme.com/billing?x=1" },
      description: "The button does nothing",
      title: "Export is broken",
    });
    expect((await status())?.firstReport).toMatchObject({
      hasScreenshot: false,
      host: "app.acme.com",
      sdkVersion: "0.4.1",
      title: "Export is broken",
    });
  });

  test("an inactive key says so and refuses nothing", async () => {
    const { status } = await setup({ isActive: false });
    expect(await status()).toMatchObject({
      publicKeyActive: false,
      refusedHost: null,
    });
  });

  test("other people and other organizations learn nothing", async () => {
    const { callFrom, organizationId, status, t } = await setup();
    await callFrom("https://app.acme.com");
    expect(await status(OUTSIDER)).toBeNull();
    expect(
      await t.query(api.feedback.install_status.get, { organizationId })
    ).toBeNull();

    const otherId = await t.run(async (ctx) => {
      const id = await seedOrganization(ctx, { slug: "other" });
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: id,
        role: "member",
        userId: OUTSIDER._id,
      });
      return id;
    });
    const other = await t
      .withIdentity({ sessionId: OUTSIDER._id, subject: OUTSIDER._id })
      .query(api.feedback.install_status.get, { organizationId: otherId });
    expect(other?.lastSeen).toBeNull();
  });
});
