/// <reference types="vite/client" />
import { ConvexError } from "convex/values";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import { seedGithubConnection, seedOrganization } from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";
import {
  githubFailureOf,
  githubRefusal,
  readGithubFailure,
} from "../github_failure";
import { stubGithubApp } from "./github_app.fixtures";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };

const refusal = async (status: number, body = "") =>
  githubFailureOf(
    await githubRefusal(new Response(body, { status }), "testing")
  );

beforeEach(() => {
  vi.spyOn(console, "error").mockReturnValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("what a refusal of GitHub means", () => {
  test.each([401, 403, 404])("%i: Reflet lost its access", async (status) => {
    expect(await refusal(status)).toBe("access_lost");
  });

  test("a rate limit is not lost access, though both are a 403", async () => {
    expect(await refusal(403, "API rate limit exceeded")).toBe("busy");
    expect(await refusal(429)).toBe("busy");
  });

  test("an outage, a local address, and the rest", async () => {
    expect(await refusal(502)).toBe("unavailable");
    expect(
      await refusal(422, "url is not reachable over the public internet")
    ).toBe("local_address");
    expect(await refusal(422)).toBe("unknown");
    expect(githubFailureOf(new Error("boom"))).toBe("unknown");
    expect(githubFailureOf(new ConvexError("Not authenticated"))).toBe(
      "unknown"
    );
  });

  test("GitHub’s own words go to the log", async () => {
    await refusal(404, '{"message":"Not Found"}');
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('404 {"message":"Not Found"}')
    );
  });
});

test("a text stored before the codes is not shown as it is", () => {
  expect(readGithubFailure("Failed to get token: {json}")).toBe("unknown");
  expect(readGithubFailure("busy")).toBe("busy");
  expect(readGithubFailure(undefined)).toBeUndefined();
});

describe("reading from a repository Reflet may no longer open", () => {
  const setup = async () => {
    stubGithubApp();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ message: "Integration not found" }, { status: 404 })
      )
    );
    const t = setupTest({ authUsers: [ADMIN] });
    const organizationId = await t.run(async (ctx) => {
      const orgId = await seedOrganization(ctx);
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: orgId,
        role: "owner",
        userId: ADMIN._id,
      });
      await seedGithubConnection(ctx, orgId, { repositoryId: "repo-1" });
      return orgId;
    });
    const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
    return { admin, organizationId, t };
  };

  test("the releases: the team gets the reason as a code", async () => {
    const { admin, organizationId, t } = await setup();

    await t.action(internal.integrations.github.sync.syncAllReleases, {
      organizationId,
    });

    expect(
      await admin.query(api.integrations.github.queries.getConnectionStatus, {
        organizationId,
      })
    ).toMatchObject({ lastSyncError: "access_lost", lastSyncStatus: "error" });
  });

  test("the issues: whoever pressed the button gets it too", async () => {
    const { admin, organizationId } = await setup();

    const refused = await admin
      .action(api.integrations.github.client_actions.syncIssues, {
        organizationId,
      })
      .catch((error: unknown) => error);

    expect(githubFailureOf(refused)).toBe("access_lost");
    expect(
      await admin.query(api.integrations.github.issues.getIssueSyncStatus, {
        organizationId,
      })
    ).toMatchObject({ lastSyncError: "access_lost", lastSyncStatus: "error" });
  });
});
