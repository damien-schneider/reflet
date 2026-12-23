/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import { requestDoc, setupWorkspace } from "../../__tests__/workspace.fixtures";

const ADDRESS = "ada@example.com";
const WORDS = "The CSV has no rows";
const PUBLISHED = `${WORDS}\n\n---\nContact: ${ADDRESS}`;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const report = (fields: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) =>
      seedFeedback(ctx, organizationId, {
        description: PUBLISHED,
        source: "widget",
        updatedAt: 5,
        ...fields,
      })
    );
  const backfill = async () => {
    await t.mutation(internal.feedback.backfill.contact_emails.run, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };
  return { ...workspace, backfill, report };
};

test("moves the address of every report into its field, and changes nothing the second time", async () => {
  const { backfill, report, t } = await setup();
  const ids: Id<"feedback">[] = [];
  for (let index = 0; index < 60; index += 1) {
    ids.push(await report());
  }

  await backfill();
  const moved = await Promise.all(ids.map((id) => requestDoc(t, id)));
  for (const request of moved) {
    expect(request).toMatchObject({
      contactEmail: ADDRESS,
      description: WORDS,
      updatedAt: 5,
    });
  }

  await backfill();
  expect(await Promise.all(ids.map((id) => requestDoc(t, id)))).toEqual(moved);
});

test("moves an address without a dot, which older SDKs let through", async () => {
  const { backfill, report, t } = await setup();
  const feedbackId = await report({
    description: `${WORDS}\n\n---\nContact: ada@example`,
  });
  await backfill();
  expect(await requestDoc(t, feedbackId)).toMatchObject({
    contactEmail: "ada@example",
    description: WORDS,
  });
});

test("leaves what people wrote themselves", async () => {
  const { backfill, report, t } = await setup();
  const ids = [
    await report({ source: "web" }),
    await report({ contactEmail: "eve@example.com" }),
    await report({ description: `Contact: ${ADDRESS}` }),
  ];
  const before = await Promise.all(ids.map((id) => requestDoc(t, id)));
  await backfill();
  expect(await Promise.all(ids.map((id) => requestDoc(t, id)))).toEqual(before);
});

test("cleans the copies a merge and the triage kept", async () => {
  const { admin, backfill, organizationId, report, t } = await setup();
  const feedbackId = await report();
  const targetFeedbackId = await report({ description: "Same here" });
  await admin.mutation(api.duplicates.merge.mergeFeedback, {
    sourceFeedbackId: feedbackId,
    targetFeedbackId,
  });
  await t.run((ctx) =>
    ctx.db.insert("feedbackTriageRuns", {
      applyModeration: false,
      criteriaVersion: "1",
      feedbackId,
      input: { description: PUBLISHED, title: "Export is empty" },
      inputVersion: "1",
      model: "test",
      organizationId,
      questions: [],
      startedAt: 1,
      status: "completed",
      tags: [],
      thresholds: { clarification: 1, junk: 1, maxTags: 1, tag: 1 },
    })
  );

  await backfill();
  const copies = await t.run(async (ctx) => ({
    merge: await ctx.db.query("mergeHistory").unique(),
    run: await ctx.db.query("feedbackTriageRuns").unique(),
  }));
  expect(copies.merge?.sourceDescription).toBe(WORDS);
  expect(copies.run?.input).toEqual({
    description: WORDS,
    title: "Export is empty",
  });
});

test("clears only the AI texts that repeat the address", async () => {
  const { backfill, report, t } = await setup();
  const feedbackId = await report({
    aiClarification: `Answer ${ADDRESS} about the export`,
    aiClarificationGeneratedAt: 3,
    aiDraftReply: "Thanks, we are on it",
    aiDraftReplyGeneratedAt: 4,
  });
  await backfill();
  const request = await requestDoc(t, feedbackId);
  expect(request.aiClarification).toBeUndefined();
  expect(request.aiClarificationGeneratedAt).toBeUndefined();
  expect(request).toMatchObject({
    aiDraftReply: "Thanks, we are on it",
    aiDraftReplyGeneratedAt: 4,
  });
});
