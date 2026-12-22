/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import type { TestContext } from "../../../test.helpers";
import { setupTest } from "../../../test.helpers";
import { STATUS_TEST_USERS, setupStatusTest } from "../status_seed.fixture";

const URL_TO_TEST = "https://api.example.com/health";

const answerWith = (status: number) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: URL | string) =>
      String(input).startsWith("https://cloudflare-dns.com")
        ? Response.json({ Answer: [{ data: "93.184.216.34", type: 1 }] })
        : new Response(null, { status })
    )
  );
};

describe("testMonitor", () => {
  let t: TestContext;

  beforeEach(() => {
    t = setupTest({ authUsers: STATUS_TEST_USERS });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("says how a URL answers without saving anything", async () => {
    answerWith(200);
    const { organizationId, owner } = await setupStatusTest(t);

    const result = await owner.action(api.status.monitorTest.testMonitor, {
      organizationId,
      url: URL_TO_TEST,
    });

    expect(result).toMatchObject({
      failureReason: null,
      isUp: true,
      statusCode: 200,
    });
    const saved = await t.run(async (ctx) => ({
      checks: await ctx.db.query("statusChecks").collect(),
      monitors: await ctx.db.query("statusMonitors").collect(),
    }));
    expect(saved).toEqual({ checks: [], monitors: [] });
  });

  test("says why a check would fail", async () => {
    answerWith(503);
    const { organizationId, owner } = await setupStatusTest(t);

    expect(
      await owner.action(api.status.monitorTest.testMonitor, {
        organizationId,
        url: URL_TO_TEST,
      })
    ).toMatchObject({ failureReason: "Returned status 503", isUp: false });
    expect(
      await owner.action(api.status.monitorTest.testMonitor, {
        expectedStatusCodes: [200, 204],
        organizationId,
        url: URL_TO_TEST,
      })
    ).toMatchObject({
      failureReason: "Expected status one of 200, 204, got 503",
    });
  });

  test("is for admins and public addresses only", async () => {
    answerWith(200);
    const { member, organizationId, owner } = await setupStatusTest(t);

    await expect(
      member.action(api.status.monitorTest.testMonitor, {
        organizationId,
        url: URL_TO_TEST,
      })
    ).rejects.toThrow();
    await expect(
      owner.action(api.status.monitorTest.testMonitor, {
        organizationId,
        url: "http://localhost:3000",
      })
    ).rejects.toThrow("URL must point to a public host");
  });
});

test("createMonitor keeps the slow threshold it is given", async () => {
  const t = setupTest({ authUsers: STATUS_TEST_USERS });
  const { organizationId, owner } = await setupStatusTest(t);

  const monitorId = await owner.mutation(api.status.monitors.createMonitor, {
    degradedResponseTimeMs: 1000,
    name: "API",
    organizationId,
    url: URL_TO_TEST,
  });

  expect(await t.run((ctx) => ctx.db.get(monitorId))).toMatchObject({
    degradedResponseTimeMs: 1000,
  });
});
