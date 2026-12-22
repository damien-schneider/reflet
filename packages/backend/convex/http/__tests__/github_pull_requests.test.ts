/// <reference types="vite/client" />

import { afterEach, describe, expect, test, vi } from "vitest";
import type { Doc, Id } from "../../_generated/dataModel";
import { CLAIM_TTL_MS } from "../../feedback/agent_queue";
import { hmacSha256Hex } from "../../shared/hmac";
import {
  seedFeedback,
  seedGithubConnection,
  seedOrganization,
} from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const SECRET = "app-webhook-secret";
const INSTALLATION_ID = 4242;
const REPOSITORY_ID = 100;
const PR_URL = "https://github.com/acme/app/pull/7";

const setup = async (overrides: Partial<Doc<"feedback">> = {}) => {
  vi.stubEnv("GITHUB_WEBHOOK_SECRET", SECRET);
  const t = setupTest();
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const otherOrganizationId = await seedOrganization(ctx, { slug: "other" });
    await seedGithubConnection(ctx, organizationId, {
      installationId: String(INSTALLATION_ID),
      repositoryId: String(REPOSITORY_ID),
    });
    return {
      feedbackId: await seedFeedback(ctx, organizationId, overrides),
      foreignFeedbackId: await seedFeedback(ctx, otherOrganizationId),
    };
  });

  const send = async (event: {
    action: string;
    body: string;
    changes?: { body: { from: string } };
    merged?: boolean;
    state?: "closed" | "open";
  }) => {
    const { action, body, changes, merged = false, state = "open" } = event;
    const payload = JSON.stringify({
      action,
      changes,
      installation: { id: INSTALLATION_ID },
      pull_request: {
        base: { ref: "main" },
        body,
        head: { ref: "fix", sha: "abc" },
        html_url: PR_URL,
        id: 1,
        merged,
        merged_at: merged ? "2026-01-01T00:00:00Z" : null,
        number: 7,
        state,
        title: "Keep the draft",
        user: null,
      },
      repository: { full_name: "acme/app", id: REPOSITORY_ID },
    });
    const response = await t.fetch("/github-webhook", {
      body: payload,
      headers: {
        "X-GitHub-Event": "pull_request",
        "X-Hub-Signature-256": `sha256=${await hmacSha256Hex(SECRET, payload)}`,
      },
      method: "POST",
    });
    expect(response.status).toBe(200);
    await t.finishInProgressScheduledFunctions();
  };
  const read = (id: Id<"feedback">) => t.run((ctx) => ctx.db.get(id));
  return { ...ids, read, send };
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("pull requests that fix a request", () => {
  test("an open one is linked, and never to another organization's request", async () => {
    const { feedbackId, foreignFeedbackId, read, send } = await setup();

    await send({
      action: "opened",
      body: `fixes reflet:${feedbackId}, fixes reflet:${foreignFeedbackId}`,
    });

    expect((await read(feedbackId))?.linkedPullRequest).toMatchObject({
      number: 7,
      state: "open",
      url: PR_URL,
    });
    expect((await read(foreignFeedbackId))?.linkedPullRequest).toBeUndefined();
  });

  test("merging it completes the request", async () => {
    const { feedbackId, read, send } = await setup();
    const body = `fixes reflet:${feedbackId}`;
    await send({ action: "opened", body });
    await send({ action: "closed", body, merged: true, state: "closed" });

    const feedback = await read(feedbackId);
    expect(feedback?.status).toBe("completed");
    expect(feedback?.linkedPullRequest?.state).toBe("merged");
  });

  test("removing the reference unlinks it", async () => {
    const { feedbackId, read, send } = await setup();
    const body = `fixes reflet:${feedbackId}`;
    await send({ action: "opened", body });
    await send({
      action: "edited",
      body: "Nothing to see",
      changes: { body: { from: body } },
    });

    expect((await read(feedbackId))?.linkedPullRequest).toBeUndefined();
  });

  test("closing it without merging frees a claim whose time is up", async () => {
    const { feedbackId, read, send } = await setup({
      claimedAt: Date.now() - CLAIM_TTL_MS - 1000,
      claimedBy: "claude@laptop",
      status: "in_progress",
    });
    const body = `fixes reflet:${feedbackId}`;
    await send({ action: "opened", body });
    expect((await read(feedbackId))?.claimedBy).toBe("claude@laptop");

    await send({ action: "closed", body, state: "closed" });

    await vi.waitFor(async () => {
      const feedback = await read(feedbackId);
      expect(feedback?.linkedPullRequest).toBeUndefined();
      expect(feedback?.claimedBy).toBeUndefined();
    });
  });
});
