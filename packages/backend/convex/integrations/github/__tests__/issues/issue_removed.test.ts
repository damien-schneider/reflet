/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { internal } from "../../../../_generated/api";
import type { Doc } from "../../../../_generated/dataModel";
import {
  seedFeedback,
  seedGithubConnection,
  seedGithubIssue,
  seedOrganization,
} from "../../../../test.fixtures";
import { setupTest } from "../../../../test.helpers";

const LINK = {
  githubHtmlUrl: "https://github.com/acme/app/issues/42",
  githubIssueId: "issue-1",
  githubIssueNumber: 42,
};

const setup = async (link: Partial<Doc<"feedback">> = LINK) => {
  const t = setupTest();
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const connectionId = await seedGithubConnection(ctx, organizationId);
    const feedbackId = await seedFeedback(ctx, organizationId, link);
    await seedGithubIssue(ctx, organizationId, {
      githubConnectionId: connectionId,
      refletFeedbackId: feedbackId,
    });
    return { connectionId, feedbackId, organizationId };
  });
  const hear = (action: string) =>
    t.mutation(
      internal.integrations.github.webhook_events.processIssueWebhook,
      {
        action,
        connectionId: ids.connectionId,
        issue: {
          createdAt: 1,
          htmlUrl: LINK.githubHtmlUrl,
          id: LINK.githubIssueId,
          labels: [],
          number: LINK.githubIssueNumber,
          state: "open",
          title: "Draft lost on save",
          updatedAt: 2,
        },
        organizationId: ids.organizationId,
      }
    );
  const request = () => t.run((ctx) => ctx.db.get(ids.feedbackId));
  return { ...ids, hear, request, t };
};

describe("an issue that is gone from the repository", () => {
  test.each(["deleted", "transferred"])(
    "%s: the request forgets it and can get a new one",
    async (action) => {
      const { hear, request, t } = await setup();

      await hear(action);

      const feedback = await request();
      expect(feedback).toMatchObject({
        status: "open",
        title: "Draft lost on save",
      });
      expect(feedback).not.toHaveProperty("githubHtmlUrl");
      expect(feedback).not.toHaveProperty("githubIssueId");
      expect(feedback).not.toHaveProperty("githubIssueNumber");
      expect(
        await t.run((ctx) => ctx.db.query("githubIssues").collect())
      ).toEqual([]);
    }
  );

  test("a request that is linked to another issue by now keeps that link", async () => {
    const { hear, request } = await setup({
      ...LINK,
      githubIssueId: "issue-2",
      githubIssueNumber: 43,
    });

    await hear("deleted");

    expect(await request()).toMatchObject({
      githubIssueId: "issue-2",
      githubIssueNumber: 43,
    });
  });
});
