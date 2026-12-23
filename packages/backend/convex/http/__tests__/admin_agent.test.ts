/// <reference types="vite/client" />

import { afterEach, describe, expect, test, vi } from "vitest";
import { hashSecretKey } from "../../feedback/api_auth";
import { stubGithubApp } from "../../integrations/github/__tests__/github_app.fixtures";
import {
  seedFeedback,
  seedGithubConnection,
  seedOrganization,
} from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const SECRET_KEY = "fb_sec_agent";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function setup() {
  const t = setupTest();
  const { deletedFeedbackId, feedback, organizationId, otherOrgFeedbackId } =
    await t.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx);
      await ctx.db.insert("organizationApiKeys", {
        createdAt: Date.now(),
        isActive: true,
        name: "Agent",
        organizationId,
        publicKey: "fb_pub_agent",
        secretKeyHash: await hashSecretKey(SECRET_KEY),
      });
      const deleted = await seedFeedback(ctx, organizationId);
      await ctx.db.delete(deleted);
      const otherOrg = await seedOrganization(ctx, { slug: "other-org" });
      return {
        deletedFeedbackId: deleted,
        feedback: {
          claimedByOther: await seedFeedback(ctx, organizationId, {
            claimedAt: Date.now(),
            claimedBy: "agent-1",
          }),
          merged: await seedFeedback(ctx, organizationId, { isMerged: true }),
          open: await seedFeedback(ctx, organizationId),
        },
        organizationId,
        otherOrgFeedbackId: await seedFeedback(ctx, otherOrg),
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
  return {
    call,
    deletedFeedbackId,
    feedback,
    organizationId,
    otherOrgFeedbackId,
    t,
  };
}

describe("admin agent routes reject bad input as client errors", () => {
  test.each([
    ["/api/v1/admin/feedback/next?statuses=bogus", "Invalid status: bogus"],
    [
      "/api/v1/admin/feedback/next?limit=abc",
      "limit must be a positive integer",
    ],
    ["/api/v1/admin/feedback/next?limit=0", "limit must be a positive integer"],
  ])("GET %s → 400", async (path, message) => {
    const { call } = await setup();
    const response = await call(path);
    expect(response.status).toBe(400);
    expect(response.body.error).toBe(message);
  });

  test("claiming without claimedBy is a 400 naming the field", async () => {
    const { call } = await setup();
    const response = await call("/api/v1/admin/feedback/claim-next", {});
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Missing required field: claimedBy");
  });

  test("a body limit follows the query-string rule", async () => {
    const { call } = await setup();
    const path = "/api/v1/admin/feedback/claim-next";

    const numeric = await call(path, { claimedBy: "bot", limit: "3" });
    const garbage = await call(path, { claimedBy: "bot", limit: "abc" });

    expect(numeric.status).toBe(200);
    expect(garbage.status).toBe(400);
    expect(garbage.body.error).toBe("limit must be a positive integer");
  });

  test.each([
    "/api/v1/admin/feedback/claim",
    "/api/v1/admin/feedback/create-github-issue",
  ])(
    "%s answers 400 for a malformed ID and 404 for an unknown one",
    async (path) => {
      const { call, deletedFeedbackId, otherOrgFeedbackId } = await setup();
      const body = (feedbackId: string) => ({ claimedBy: "bot", feedbackId });

      const malformed = await call(path, body("not-an-id"));
      const deleted = await call(path, body(deletedFeedbackId));
      const otherOrg = await call(path, body(otherOrgFeedbackId));

      expect(malformed).toEqual({
        body: { error: "Invalid feedbackId" },
        status: 400,
      });
      expect(deleted).toEqual({
        body: { error: "Feedback not found" },
        status: 404,
      });
      expect(otherOrg).toEqual({
        body: { error: "Feedback not found" },
        status: 404,
      });
    }
  );
});

describe("admin agent routes answer 409 when the feedback can’t be taken", () => {
  test("claiming merged feedback or feedback another agent holds", async () => {
    const { call, feedback } = await setup();
    const claim = (feedbackId: string) =>
      call("/api/v1/admin/feedback/claim", { claimedBy: "bot", feedbackId });

    const merged = await claim(feedback.merged);
    const taken = await claim(feedback.claimedByOther);

    expect(merged).toEqual({
      body: { error: "Feedback was merged into another post" },
      status: 409,
    });
    expect(taken).toEqual({
      body: { error: "Feedback is already claimed by agent-1" },
      status: 409,
    });
  });

  test("creating a GitHub issue with no repository connected", async () => {
    const { call, feedback } = await setup();

    const response = await call("/api/v1/admin/feedback/create-github-issue", {
      feedbackId: feedback.open,
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toContain("No GitHub repository connected");
  });

  test.each([
    [403, 409, "GitHub no longer lets Reflet into this repository."],
    [429, 429, "Reflet asked GitHub for too much at once."],
    [503, 503, "GitHub has a problem of its own."],
    [422, 502, "GitHub refused this."],
  ])(
    "GitHub answering %i reads as a sentence and answers %i",
    async (theirs, ours, sentence) => {
      const { call, feedback, organizationId, t } = await setup();
      await t.run((ctx) => seedGithubConnection(ctx, organizationId));
      stubGithubApp();
      vi.spyOn(console, "error").mockReturnValue(undefined);
      vi.stubGlobal("fetch", async (url: URL | string) =>
        String(url).endsWith("/access_tokens")
          ? Response.json({ expires_at: "2100-01-01", token: "token" })
          : Response.json({ message: "x" }, { status: theirs })
      );

      const response = await call(
        "/api/v1/admin/feedback/create-github-issue",
        {
          feedbackId: feedback.open,
        }
      );

      expect(response.status).toBe(ours);
      expect(response.body.error).toContain(sentence);
    }
  );
});
