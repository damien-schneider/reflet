/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import schema from "../../../schema";
import {
  scheduledFunctionNames,
  seedFeedback,
  seedGithubConnection,
  seedGithubIssue,
  seedOrganization,
} from "../../../test.fixtures";
import { modules, setupTest } from "../../../test.helpers";
import {
  deleteConnectionCascade,
  forgetPreviousRepository,
} from "../connection_cleanup";

async function seedSyncSetup(
  ctx: MutationCtx,
  options: {
    connection?: Partial<Doc<"githubConnections">>;
    mappingAutoSync?: boolean;
  } = {}
) {
  const organizationId = await seedOrganization(ctx);
  const connectionId = await seedGithubConnection(ctx, organizationId, {
    autoSyncIssues: true,
    issuesSyncEnabled: true,
    ...options.connection,
  });
  await ctx.db.insert("githubLabelMappings", {
    autoSync: options.mappingAutoSync ?? true,
    createdAt: 1,
    githubConnectionId: connectionId,
    githubLabelName: "Bug",
    organizationId,
    updatedAt: 1,
  });
  return { connectionId, organizationId };
}

function labeledIssuePayload(labels: string[]) {
  return {
    createdAt: 1,
    htmlUrl: "https://github.com/acme/app/issues/42",
    id: "issue-1",
    labels,
    number: 42,
    state: "open" as const,
    title: "Draft lost on save",
    updatedAt: 2,
  };
}

const autoImport =
  internal.integrations.github.issue_actions.autoImportIssueToFeedback;

describe("GitHub issue import", () => {
  test("an issue labeled after it was opened is scheduled for import", async () => {
    const t = setupTest();
    const ids = await t.run(async (ctx) => {
      const setup = await seedSyncSetup(ctx);
      const issueId = await seedGithubIssue(ctx, setup.organizationId, {
        githubConnectionId: setup.connectionId,
      });
      return { ...setup, issueId };
    });

    await t.mutation(
      internal.integrations.github.webhook_events.processIssueWebhook,
      {
        action: "labeled",
        connectionId: ids.connectionId,
        issue: labeledIssuePayload(["bug"]),
        organizationId: ids.organizationId,
      }
    );
    const scheduled = await t.run(scheduledFunctionNames);
    expect(scheduled).toContain(
      "integrations/github/issue_actions:autoImportIssueToFeedback"
    );

    await t.mutation(autoImport, { issueId: ids.issueId });
    const row = await t.run(async (ctx) => await ctx.db.get(ids.issueId));
    expect(row?.refletFeedbackId).toBeDefined();
  });

  test("turning issue sync off stops auto-import even if auto-import stays on", async () => {
    const t = setupTest();
    const issueId = await t.run(async (ctx) => {
      const setup = await seedSyncSetup(ctx, {
        connection: { issuesSyncEnabled: false },
      });
      return await seedGithubIssue(ctx, setup.organizationId, {
        githubConnectionId: setup.connectionId,
        githubLabels: ["bug"],
      });
    });

    await t.mutation(autoImport, { issueId });

    const feedback = await t.run(
      async (ctx) => await ctx.db.query("feedback").collect()
    );
    expect(feedback).toHaveLength(0);
  });

  test("importing twice never creates duplicate feedback", async () => {
    const t = setupTest();
    const issueId = await t.run(async (ctx) => {
      const setup = await seedSyncSetup(ctx);
      return await seedGithubIssue(ctx, setup.organizationId, {
        githubConnectionId: setup.connectionId,
        githubLabels: ["bug"],
      });
    });

    await t.mutation(autoImport, { issueId });
    await t.mutation(autoImport, { issueId });

    const feedback = await t.run(
      async (ctx) => await ctx.db.query("feedback").collect()
    );
    expect(feedback).toHaveLength(1);
  });

  test("manual sync imports through mappings with auto-sync off and fires feedback.created", async () => {
    const t = setupTest();
    const organizationId = await t.run(async (ctx) => {
      const setup = await seedSyncSetup(ctx, { mappingAutoSync: false });
      await seedGithubIssue(ctx, setup.organizationId, {
        githubConnectionId: setup.connectionId,
        githubLabels: ["bug"],
      });
      await ctx.db.insert("organizationWebhooks", {
        consecutiveFailures: 0,
        createdAt: 1,
        events: ["feedback.created"],
        isActive: true,
        organizationId: setup.organizationId,
        secret: "whsec_test",
        updatedAt: 1,
        url: "https://example.com/hook",
      });
      return setup.organizationId;
    });

    const result = await t.mutation(
      internal.integrations.github.issue_mappings.autoImportIssuesByLabel,
      { organizationId }
    );

    expect(result.imported).toBe(1);
    const deliveries = await t.run(
      async (ctx) => await ctx.db.query("webhookDeliveries").collect()
    );
    expect(deliveries.map((delivery) => delivery.event)).toEqual([
      "feedback.created",
    ]);
  });

  test("a full plan takes no issue until there is room", async () => {
    const t = setupTest();
    const { issueId, organizationId } = await t.run(async (ctx) => {
      const setup = await seedSyncSetup(ctx);
      for (let index = 0; index < 99; index++) {
        await seedFeedback(ctx, setup.organizationId);
      }
      await seedGithubIssue(ctx, setup.organizationId, {
        githubConnectionId: setup.connectionId,
        githubLabels: ["bug"],
      });
      return {
        issueId: await seedGithubIssue(ctx, setup.organizationId, {
          githubConnectionId: setup.connectionId,
          githubIssueId: "issue-2",
          githubLabels: ["bug"],
        }),
        organizationId: setup.organizationId,
      };
    });
    const isOnBoard = async () =>
      (await t.run((ctx) => ctx.db.get(issueId)))?.refletFeedbackId !==
      undefined;
    const importAll = () =>
      t.mutation(
        internal.integrations.github.issue_mappings.autoImportIssuesByLabel,
        { organizationId }
      );

    expect(await importAll()).toEqual({ imported: 1 });
    await t.mutation(autoImport, { issueId });
    expect(await isOnBoard()).toBe(false);

    await t.run(async (ctx) => {
      const request = await ctx.db.query("feedback").first();
      if (request) {
        await ctx.db.patch(request._id, { deletedAt: Date.now() });
      }
    });
    await t.mutation(autoImport, { issueId });
    expect(await isOnBoard()).toBe(true);
  });
});

describe("GitHub connection cleanup", () => {
  async function countConnectionRows(
    ctx: MutationCtx,
    connectionId: Id<"githubConnections">
  ) {
    const issues = await ctx.db
      .query("githubIssues")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connectionId)
      )
      .collect();
    const mappings = await ctx.db
      .query("githubLabelMappings")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connectionId)
      )
      .collect();
    return { issues: issues.length, mappings: mappings.length };
  }

  test("disconnecting removes synced issues and label mappings", async () => {
    const t = convexTest(schema, modules);
    const counts = await t.run(async (ctx) => {
      const setup = await seedSyncSetup(ctx);
      await seedGithubIssue(ctx, setup.organizationId, {
        githubConnectionId: setup.connectionId,
      });
      await deleteConnectionCascade(ctx, setup.connectionId);
      return await countConnectionRows(ctx, setup.connectionId);
    });
    expect(counts).toEqual({ issues: 0, mappings: 0 });
  });

  test("switching repository drops the old webhook so the new one gets created", async () => {
    const t = convexTest(schema, modules);
    const connection = await t.run(async (ctx) => {
      const setup = await seedSyncSetup(ctx, {
        connection: {
          autoSyncReleases: true,
          webhookId: "hook-1",
          webhookSecret: "secret",
        },
      });
      await seedGithubIssue(ctx, setup.organizationId, {
        githubConnectionId: setup.connectionId,
      });
      const before = await ctx.db.get(setup.connectionId);
      if (!before) {
        throw new Error("connection missing");
      }
      await forgetPreviousRepository(ctx, before);
      return {
        doc: await ctx.db.get(setup.connectionId),
        rows: await countConnectionRows(ctx, setup.connectionId),
        scheduled: await scheduledFunctionNames(ctx),
      };
    });
    expect(connection.doc?.webhookId).toBeUndefined();
    expect(connection.doc?.autoSyncReleases).toBe(false);
    expect(connection.rows).toEqual({ issues: 0, mappings: 1 });
    expect(connection.scheduled).toContain(
      "integrations/github/webhook_actions:removeReplacedWebhook"
    );
  });
});
