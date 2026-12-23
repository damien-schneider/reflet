/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import {
  LONGEST_CHAT_MESSAGE,
  LONGEST_COMMENT,
  LONGEST_DETAILS,
  LONGEST_TITLE,
} from "../../../../widget-core/src/api/limits";
import type { Doc } from "../../_generated/dataModel";
import { hashSecretKey } from "../../feedback/api_auth";
import {
  MAX_COMMENT_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_SUPPORT_MESSAGE_LENGTH,
  MAX_TITLE_LENGTH,
} from "../../shared/constants";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const PUBLIC_KEY = "fb_pub_widget";
const SECRET_KEY = "fb_sec_widget";
const REPORT = { description: "It breaks", title: "Checkout" };

const base64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

/** What `signUser` of the SDK does: HMAC with the hash of the secret key. */
async function signUser(user: Record<string, string>): Promise<string> {
  const encoder = new TextEncoder();
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const data = [
    { alg: "HS256", typ: "JWT" },
    { ...user, exp },
  ]
    .map((part) => base64Url(encoder.encode(JSON.stringify(part))))
    .join(".");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(await hashSecretKey(SECRET_KEY)),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return `${data}.${base64Url(new Uint8Array(signature))}`;
}

async function setup(overrides: Partial<Doc<"organizations">> = {}) {
  const t = setupTest();
  await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx, overrides);
    await ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "Widget",
      organizationId,
      publicKey: PUBLIC_KEY,
      secretKeyHash: await hashSecretKey(SECRET_KEY),
    });
  });
  const get = (path: string, key = PUBLIC_KEY) =>
    t.fetch(path, { headers: { Authorization: `Bearer ${key}` } });
  const post = (
    path: string,
    options: { key?: string; userToken?: string } = {}
  ) =>
    t.fetch(path, {
      body: JSON.stringify(REPORT),
      headers: {
        Authorization: `Bearer ${options.key ?? PUBLIC_KEY}`,
        ...(options.userToken ? { "X-User-Token": options.userToken } : {}),
      },
      method: "POST",
    });
  const feedbackCount = () =>
    t.run(async (ctx) => (await ctx.db.query("feedback").collect()).length);
  return { feedbackCount, get, post, t };
}

describe("GET /api/v1/widget/config", () => {
  test("answers for a private organization without naming it", async () => {
    const { get } = await setup({
      feedbackWidgetSettings: { position: "bottom-left" },
      isPublic: false,
      name: "Secret project",
    });
    const response = await get("/api/v1/widget/config");
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).not.toContain("Secret project");
    expect(JSON.parse(body)).toMatchObject({
      isPublic: false,
      widget: { enabled: true, position: "bottom-left" },
      workspace: null,
    });
  });

  test("names a public organization, for the head of the widget", async () => {
    const { get } = await setup();
    const config = await (await get("/api/v1/widget/config")).json();
    expect(config.workspace).toEqual({ name: "Acme", slug: "acme" });
  });

  test("says whether the team reads ideas before they go public", async () => {
    const byDefault = await setup();
    const strict = await setup({ feedbackSettings: { requireApproval: true } });
    const answers = [byDefault, strict].map(async ({ get }) => {
      const config = await (await get("/api/v1/widget/config")).json();
      return config.needsApproval;
    });
    expect(await Promise.all(answers)).toEqual([false, true]);
  });

  test("needs a key", async () => {
    const { get } = await setup();
    const response = await get("/api/v1/widget/config", "fb_pub_nope");
    expect(response.status).toBe(401);
  });

  test("browsers may ask for it from another site", async () => {
    const { t } = await setup();
    const response = await t.fetch("/api/v1/widget/config", {
      method: "OPTIONS",
    });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });
});

test("widgets let people write as much as the server accepts", () => {
  expect({
    comment: LONGEST_COMMENT,
    details: LONGEST_DETAILS,
    message: LONGEST_CHAT_MESSAGE,
    title: LONGEST_TITLE,
  }).toEqual({
    comment: MAX_COMMENT_LENGTH,
    details: MAX_DESCRIPTION_LENGTH,
    message: MAX_SUPPORT_MESSAGE_LENGTH,
    title: MAX_TITLE_LENGTH,
  });
});

test("GET /api/v1/feedback carries the same widget block", async () => {
  const { get } = await setup({
    feedbackWidgetSettings: { showRoadmap: false },
  });
  const board = await (await get("/api/v1/feedback")).json();
  const config = await (await get("/api/v1/widget/config")).json();
  expect(board.widget).toEqual(config.widget);
  expect(board.widget.showRoadmap).toBe(false);
  expect(board).toMatchObject({ isPublic: true, name: "Acme", slug: "acme" });
});

describe("who can post", () => {
  test("everyone, until the team says otherwise", async () => {
    const { post } = await setup();
    expect((await post("/api/v1/feedback/create")).status).toBe(201);
  });

  test("signed in users only: refuses anonymous and unsigned senders", async () => {
    const { feedbackCount, post } = await setup({
      feedbackWidgetSettings: { whoCanPost: "signed" },
    });
    const forged = `${btoa(JSON.stringify({ alg: "none" }))}.${btoa(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, id: "1" })
    )}.`;
    for (const userToken of [undefined, forged]) {
      const response = await post("/api/v1/feedback/create", { userToken });
      expect(response.status).toBe(401);
      expect((await response.json()).error).toContain("Sign in");
    }
    expect(await feedbackCount()).toBe(0);
  });

  test("signed in users only: accepts a signed user and the team’s own key", async () => {
    const { feedbackCount, post } = await setup({
      feedbackWidgetSettings: { whoCanPost: "signed" },
    });
    const userToken = await signUser({ id: "1042", name: "Ada" });
    const signed = await post("/api/v1/feedback/create", { userToken });
    expect(signed.status).toBe(201);
    const team = await post("/api/v1/feedback/create", { key: SECRET_KEY });
    expect(team.status).toBe(201);
    expect(await feedbackCount()).toBe(2);
  });
});

describe("screenshots", () => {
  test("are refused for the widget once turned off, not for the team", async () => {
    const { post } = await setup({
      feedbackWidgetSettings: { allowScreenshots: false },
    });
    const path = "/api/v1/feedback/screenshot/upload-url";
    const refused = await post(path);
    expect(refused.status).toBe(403);
    expect((await refused.json()).error).toContain(
      "Screenshots are turned off"
    );
    expect((await post(path, { key: SECRET_KEY })).status).toBe(200);
  });

  test("can’t be saved either once turned off", async () => {
    const { t } = await setup({
      feedbackWidgetSettings: { allowScreenshots: false },
    });
    const response = await t.fetch("/api/v1/feedback/screenshot/save", {
      body: JSON.stringify({ feedbackId: "f", storageId: "s" }),
      headers: { Authorization: `Bearer ${PUBLIC_KEY}` },
      method: "POST",
    });
    expect(response.status).toBe(403);
  });
});
