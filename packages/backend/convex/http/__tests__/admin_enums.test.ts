/// <reference types="vite/client" />

import { describe, expect, test } from "vitest";
import { hashSecretKey } from "../../feedback/api_auth";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const SECRET_KEY = "fb_sec_enums";

async function setup() {
  const t = setupTest();
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "Enums",
      organizationId,
      publicKey: "fb_pub_enums",
      secretKeyHash: await hashSecretKey(SECRET_KEY),
    });
    const now = Date.now();
    return {
      feedbackId: await seedFeedback(ctx, organizationId),
      releaseId: await ctx.db.insert("releases", {
        createdAt: now,
        organizationId,
        title: "Autumn",
        updatedAt: now,
      }),
    };
  });
  const call = async (path: string, body?: Record<string, unknown>) => {
    const response = await t.fetch(path, {
      body: body ? JSON.stringify(body) : undefined,
      headers: { Authorization: `Bearer ${SECRET_KEY}` },
      method: body ? "POST" : "GET",
    });
    return { body: await response.json(), status: response.status };
  };
  return { call, ids };
}

describe("admin routes name the allowed values of an unknown choice", () => {
  test("milestone list status", async () => {
    const { call } = await setup();
    const response = await call("/api/v1/admin/milestones?status=done");
    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "status must be one of: active, completed, archived, all"
    );
  });

  test.each([
    [
      "/api/v1/admin/milestone/create",
      { color: "blue", name: "Q3", timeHorizon: "someday" },
      "timeHorizon must be one of: now, next_month, next_quarter, half_year, next_year, future",
    ],
    [
      "/api/v1/admin/release/link-feedback",
      { action: "attach" },
      "action must be one of: link, unlink",
    ],
    [
      "/api/v1/admin/feedback/set-status",
      { status: "done" },
      "status must be one of: open, under_review, planned, in_progress, completed, closed",
    ],
  ])("POST %s → 400", async (path, body, message) => {
    const { call, ids } = await setup();
    const response = await call(path, { ...ids, ...body });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe(message);
  });
});

describe("scheduling a release", () => {
  test.each([
    ["missing", {}],
    ["an ISO string", { scheduledPublishAt: "2030-01-01" }],
  ])("refuses a scheduledPublishAt that is %s", async (_case, extra) => {
    const { call, ids } = await setup();
    const response = await call("/api/v1/admin/release/schedule", {
      releaseId: ids.releaseId,
      ...extra,
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "scheduledPublishAt is required, as a time in epoch milliseconds"
    );
  });
});
