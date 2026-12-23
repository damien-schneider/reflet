/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import schema from "../../../schema";
import {
  seedFeedback,
  seedGithubConnection,
  seedGithubIssue,
  seedOrganization,
} from "../../../test.fixtures";
import { modules } from "../../../test.helpers";
import { importIssueAsFeedback } from "../issue_import";

function syncedIssue(state: "open" | "closed", stateReason?: string) {
  return {
    githubCreatedAt: 1,
    githubIssueId: "issue-1",
    githubIssueNumber: 42,
    githubLabels: [],
    githubUpdatedAt: 2,
    htmlUrl: "https://github.com/acme/app/issues/42",
    state,
    stateReason,
    title: "Draft lost on save",
  };
}

async function seedLinkedIssue(
  t: ReturnType<typeof convexTest>,
  issueState: "open" | "closed",
  feedbackStatus: Doc<"feedback">["status"]
) {
  return await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const connectionId = await seedGithubConnection(ctx, organizationId);
    const feedbackId = await seedFeedback(ctx, organizationId, {
      status: feedbackStatus,
    });
    await seedGithubIssue(ctx, organizationId, {
      githubConnectionId: connectionId,
      refletFeedbackId: feedbackId,
      state: issueState,
    });
    return { feedbackId, organizationId };
  });
}

describe("manual issue sync and linked feedback", () => {
  test("an issue closed as completed on GitHub completes its feedback", async () => {
    const t = convexTest(schema, modules);
    const { feedbackId, organizationId } = await seedLinkedIssue(
      t,
      "open",
      "in_progress"
    );

    await t.mutation(internal.integrations.github.issue_sync.saveSyncedIssues, {
      issues: [syncedIssue("closed", "completed")],
      organizationId,
    });

    const feedback = await t.run((ctx) => ctx.db.get(feedbackId));
    expect(feedback?.status).toBe("completed");
  });

  test("an issue that stayed closed leaves a status set in Reflet alone", async () => {
    const t = convexTest(schema, modules);
    const { feedbackId, organizationId } = await seedLinkedIssue(
      t,
      "closed",
      "planned"
    );

    await t.mutation(internal.integrations.github.issue_sync.saveSyncedIssues, {
      issues: [syncedIssue("closed", "not_planned")],
      organizationId,
    });

    const feedback = await t.run((ctx) => ctx.db.get(feedbackId));
    expect(feedback?.status).toBe("planned");
  });
});

describe("status of imported issues", () => {
  async function importWith(
    mappingStatus: Doc<"githubLabelMappings">["defaultStatus"],
    issueState: "open" | "closed" = "open"
  ) {
    const t = convexTest(schema, modules);
    return await t.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx, {
        feedbackSettings: { defaultStatus: "under_review" },
      });
      const connectionId = await seedGithubConnection(ctx, organizationId);
      const issueId = await seedGithubIssue(ctx, organizationId, {
        githubConnectionId: connectionId,
        state: issueState,
      });
      const mappingId = await ctx.db.insert("githubLabelMappings", {
        autoSync: true,
        createdAt: 1,
        defaultStatus: mappingStatus,
        githubConnectionId: connectionId,
        githubLabelName: "bug",
        organizationId,
        updatedAt: 1,
      });
      const [issue, mapping] = await Promise.all([
        ctx.db.get(issueId),
        ctx.db.get(mappingId),
      ]);
      if (!(issue && mapping)) {
        throw new Error("seed failed");
      }
      const feedbackId = await importIssueAsFeedback(ctx, issue, mapping);
      return (await ctx.db.get(feedbackId))?.status;
    });
  }

  test("a mapping without its own status uses the organization’s default", async () => {
    expect(await importWith(undefined)).toBe("under_review");
  });

  test("a mapping’s status wins for open issues", async () => {
    expect(await importWith("planned")).toBe("planned");
  });

  test("a closed issue never imports as an open status", async () => {
    expect(await importWith("planned", "closed")).toBe("closed");
  });
});
