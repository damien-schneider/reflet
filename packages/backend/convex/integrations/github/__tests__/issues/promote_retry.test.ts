/// <reference types="vite/client" />
import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../../../../_generated/api";
import {
  seedFeedback,
  seedGithubConnection,
  seedOrganization,
} from "../../../../test.fixtures";
import { setupTest } from "../../../../test.helpers";

const ISSUES_URL = "https://api.github.com/repos/acme/app/issues";

interface RemoteIssue {
  body: string;
  created_at: string;
  html_url: string;
  id: number;
  labels: { name: string }[];
  number: number;
  pull_request?: object;
  state: "open";
  title: string;
  updated_at: string;
}

const remoteIssue = (
  number: number,
  overrides: Partial<RemoteIssue> = {}
): RemoteIssue => ({
  body: "",
  created_at: new Date().toISOString(),
  html_url: `https://github.com/acme/app/issues/${number}`,
  id: 1000 + number,
  labels: [],
  number,
  state: "open",
  title: "Draft lost on save",
  updated_at: new Date().toISOString(),
  ...overrides,
});

/** A repository that stores the issues it is sent. */
const stubGithub = (whenCreated: () => Promise<void> | void) => {
  const issues: RemoteIssue[] = [];
  let created = 0;
  vi.stubGlobal("fetch", async (input: URL | string, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/access_tokens")) {
      return Response.json({ expires_at: "2100-01-01", token: "token" });
    }
    if (url === ISSUES_URL && init?.method === "POST") {
      const { body, title }: { body: string; title: string } = JSON.parse(
        String(init.body)
      );
      created += 1;
      const issue = remoteIssue(40 + created, { body, title });
      issues.unshift(issue);
      if (created === 1) {
        await whenCreated();
      }
      return Response.json(issue, { status: 201 });
    }
    if (url.startsWith(`${ISSUES_URL}?`)) {
      return Response.json(issues);
    }
    return Response.json({ message: "Not Found" }, { status: 404 });
  });
  return { createdCount: () => created, issues };
};

const setup = async () => {
  const t = setupTest();
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const connectionId = await seedGithubConnection(ctx, organizationId);
    const feedbackId = await seedFeedback(ctx, organizationId);
    return { connectionId, feedbackId, organizationId };
  });
  const promote = () =>
    t.action(internal.integrations.github.issue_promote.promoteFeedback, {
      feedbackId: ids.feedbackId,
      organizationId: ids.organizationId,
    });
  const request = () => t.run((ctx) => ctx.db.get(ids.feedbackId));
  const setLinked = (githubIssueId: string | undefined) =>
    t.run((ctx) => ctx.db.patch(ids.feedbackId, { githubIssueId }));
  return { ...ids, promote, request, setLinked, t };
};

beforeEach(() => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  vi.stubEnv("GITHUB_APP_ID", "1");
  vi.stubEnv(
    "GITHUB_APP_PRIVATE_KEY",
    privateKey.export({ format: "pem", type: "pkcs8" }).toString()
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("creating a GitHub issue from a request", () => {
  test("links the issue that is already there when linking failed the first time", async () => {
    const { promote, request, setLinked } = await setup();
    // Another issue takes the request while GitHub answers, so linking fails.
    const github = stubGithub(() => setLinked("issue-other"));
    await expect(promote()).rejects.toThrow("already linked");
    await setLinked(undefined);

    expect(await promote()).toEqual({
      htmlUrl: "https://github.com/acme/app/issues/41",
      issueNumber: 41,
    });

    expect(github.createdCount()).toBe(1);
    expect(await request()).toMatchObject({ githubIssueNumber: 41 });
    expect(await request()).not.toHaveProperty("githubPromotion");
  });

  test("does not take a pull request that names the request for its issue", async () => {
    const { feedbackId, promote, setLinked } = await setup();
    const github = stubGithub(() => setLinked("issue-other"));
    await expect(promote()).rejects.toThrow("already linked");
    await setLinked(undefined);
    github.issues.splice(
      0,
      1,
      remoteIssue(7, {
        body: `Fixes \`reflet:${feedbackId}\``,
        pull_request: {},
      })
    );

    expect((await promote()).issueNumber).toBe(42);
  });

  test("creates one issue when two people ask at the same moment", async () => {
    const { promote } = await setup();
    let answerToSecond: unknown;
    const github = stubGithub(async () => {
      answerToSecond ??= await promote().catch((error: unknown) => error);
    });

    await promote();

    expect(github.createdCount()).toBe(1);
    expect(String(answerToSecond)).toContain("already creating");
  });

  test("asks GitHub again when an earlier run died halfway", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { feedbackId, promote, t } = await setup();
    const github = stubGithub(() => undefined);
    await t.run((ctx) =>
      ctx.db.patch(feedbackId, {
        githubPromotion: { runningSince: Date.now(), triedSince: Date.now() },
      })
    );
    await expect(promote()).rejects.toThrow("already creating");

    vi.setSystemTime(Date.now() + 5 * 60 * 1000);

    expect((await promote()).issueNumber).toBe(41);
    expect(github.createdCount()).toBe(1);
  });
});
