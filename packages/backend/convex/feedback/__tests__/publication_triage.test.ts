import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import { scheduledFunctionNames, seedOrganization } from "../../test.fixtures";
import type { TestContext } from "../../test.helpers";
import { setupTest } from "../../test.helpers";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const admin = { _id: "admin", email: "admin@test.example", name: "Admin" };
async function submission(organization: Partial<Doc<"organizations">> = {}) {
  const t = setupTest({ authUsers: [admin] });
  const organizationId = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx, organization);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "admin",
      userId: admin._id,
    });
    return organizationId;
  });
  const { feedbackId } = await t.mutation(
    internal.feedback.api_public_write.createFeedbackByOrganization,
    { description: "", hasPrivateAccess: false, organizationId, title: "i" }
  );
  const member = t.withIdentity({ sessionId: admin._id, subject: admin._id });
  return { feedbackId, member, organizationId, t };
}
async function startRun(t: TestContext, feedbackId: Id<"feedback">) {
  const feedback = await t.run((ctx) => ctx.db.get(feedbackId));
  if (!feedback) {
    throw new Error("Feedback not found");
  }
  return t.mutation(internal.feedback.triage_runs.start, {
    feedbackId,
    input: { description: feedback.description, title: feedback.title },
    tags: [],
  });
}
const completeRun = (
  t: TestContext,
  runId: Id<"feedbackTriageRuns">,
  junk: number
) =>
  t.mutation(internal.feedback.triage_runs.complete, {
    answers: [
      { probability: junk, questionId: "junk" },
      { probability: 0.9, questionId: "needsReview" },
      { probability: 0.01, questionId: "usefulness" },
    ],
    junk,
    needsReview: 0.9,
    runId,
    tagIds: [],
    usefulness: 0.01,
  });

test("a new submission stays private before triage; suspected filler is a recommendation and stays pending without archiving", async () => {
  const { t, feedbackId, organizationId } = await submission();
  expect(
    await t.query(api.feedback.list.listByOrganization, { organizationId })
  ).toEqual([]);
  const runId = await startRun(t, feedbackId);
  await completeRun(t, runId, 0.99);
  const feedback = await t.run((ctx) => ctx.db.get(feedbackId));
  expect(feedback).toMatchObject({ aiJunk: 0.99, isApproved: false });
  expect(feedback?.deletedAt).toBeUndefined();
  expect(
    await t.query(api.feedback.queries.get, { id: feedbackId })
  ).toBeNull();
  const run = await t.run((ctx) => ctx.db.get(runId));
  expect(run?.publicationDecision).toContain("review");
});
test("human approval publishes suspected filler and survives a later high-junk result", async () => {
  const { t, member, feedbackId, organizationId } = await submission();
  await completeRun(t, await startRun(t, feedbackId), 0.99);
  await member.mutation(api.feedback.publication.setState, {
    feedbackId,
    state: "approved",
  });
  await completeRun(t, await startRun(t, feedbackId), 0.99);
  expect(
    await t.query(api.feedback.list.listByOrganization, { organizationId })
  ).toHaveLength(1);
  expect(await t.run((ctx) => ctx.db.get(feedbackId))).toMatchObject({
    isApproved: true,
    publicationReviewedBy: admin._id,
  });
});
test("human rejection archives the feedback with the existing restorable deletion mechanism and later triage cannot restore it", async () => {
  const { t, member, feedbackId, organizationId } = await submission();
  const inFlight = await startRun(t, feedbackId);
  await member.mutation(api.feedback.publication.setState, {
    feedbackId,
    state: "rejected",
  });
  expect(await completeRun(t, inFlight, 0.01)).toBe(false);
  const feedback = await t.run((ctx) => ctx.db.get(feedbackId));
  expect(feedback?.deletedAt).toBeTypeOf("number");
  expect(feedback?.publicationRejectedAt).toBeTypeOf("number");
  expect(
    await member.query(api.feedback.list.listByOrganization, { organizationId })
  ).toEqual([]);
  await member.mutation(api.feedback.actions.restore, { id: feedbackId });
  expect(await t.run((ctx) => ctx.db.get(feedbackId))).toMatchObject({
    isApproved: false,
  });
  expect(
    await t.query(api.feedback.list.listByOrganization, { organizationId })
  ).toEqual([]);
});
test("a non-suspect result follows the organization’s existing automatic approval policy", async () => {
  const { t, feedbackId, organizationId } = await submission();
  const runId = await startRun(t, feedbackId);
  await completeRun(t, runId, 0.01);
  expect(
    (await t.run((ctx) => ctx.db.get(runId)))?.publicationDecision
  ).toContain("approved");
  expect(
    await t.query(api.feedback.list.listByOrganization, { organizationId })
  ).toHaveLength(1);
});
test("edited input and superseded runs cannot apply obsolete scores", async () => {
  const { t, feedbackId } = await submission();
  const oldRun = await startRun(t, feedbackId);
  const currentRun = await startRun(t, feedbackId);
  expect(await completeRun(t, oldRun, 0.01)).toBe(false);
  await t.run((ctx) =>
    ctx.db.patch(feedbackId, { description: "New content" })
  );
  expect(await completeRun(t, currentRun, 0.99)).toBe(false);
  expect(
    (await t.run((ctx) => ctx.db.get(feedbackId)))?.aiJunk
  ).toBeUndefined();
});
const readItem = (
  submitted: {
    t: TestContext;
    feedbackId: Id<"feedback">;
    organizationId: Id<"organizations">;
  },
  includePrivateContext: boolean
) =>
  submitted.t.query(
    internal.feedback.api_public_list.getFeedbackByOrganization,
    {
      feedbackId: submitted.feedbackId,
      includePrivateContext,
      organizationId: submitted.organizationId,
    }
  );
test("a failed triage falls back to the organization’s approval policy", async () => {
  const open = await submission();
  await open.t.mutation(internal.feedback.triage_runs.fail, {
    error: "OPENROUTER_API_KEY is not set",
    runId: await startRun(open.t, open.feedbackId),
  });
  expect(await readItem(open, false)).not.toBeNull();

  const gated = await submission({
    feedbackSettings: { requireApproval: true },
  });
  await gated.t.mutation(internal.feedback.triage_runs.fail, {
    error: "OPENROUTER_API_KEY is not set",
    runId: await startRun(gated.t, gated.feedbackId),
  });
  expect(await readItem(gated, false)).toBeNull();
});
describe("triage of a request the team wrote on already", () => {
  const writeOn = async (comment: { isInternal: boolean }) => {
    const submitted = await submission();
    await submitted.member.mutation(api.feedback.comments.create, {
      body: "The third refund he fishes for. Ignore him.",
      feedbackId: submitted.feedbackId,
      ...comment,
    });
    const runId = await startRun(submitted.t, submitted.feedbackId);
    return { ...submitted, runId };
  };
  const decisionOf = async ({
    runId,
    t,
  }: Awaited<ReturnType<typeof writeOn>>) =>
    (await t.run((ctx) => ctx.db.get(runId)))?.publicationDecision;

  test("leaves it to a teammate, so no reply goes public by itself", async () => {
    const sorted = await writeOn({ isInternal: false });
    await completeRun(sorted.t, sorted.runId, 0.01);
    expect(await readItem(sorted, false)).toBeNull();
    expect(await decisionOf(sorted)).toContain("Left pending");

    const failed = await writeOn({ isInternal: false });
    await failed.t.mutation(internal.feedback.triage_runs.fail, {
      error: "OPENROUTER_API_KEY is not set",
      runId: failed.runId,
    });
    expect(await readItem(failed, false)).toBeNull();
    expect(await decisionOf(failed)).toContain("Left pending");
  });

  test("goes on as usual after a note, which stays with the team", async () => {
    const sorted = await writeOn({ isInternal: true });
    await completeRun(sorted.t, sorted.runId, 0.01);
    expect(await readItem(sorted, false)).not.toBeNull();
  });
});
test("an edit during triage re-runs moderation on the new text", async () => {
  const { t, feedbackId } = await submission();
  const runId = await startRun(t, feedbackId);
  await t.run((ctx) => ctx.db.patch(feedbackId, { title: "Edited" }));
  const triageJobs = () =>
    t.run(async (ctx) =>
      (await scheduledFunctionNames(ctx)).filter((name) =>
        name.includes("processAutoTagging")
      )
    );
  const before = (await triageJobs()).length;
  expect(await completeRun(t, runId, 0.01)).toBe(false);
  expect(await triageJobs()).toHaveLength(before + 1);
});
test("the secret key reads a pending submission with its publication state", async () => {
  const pending = await submission();
  expect(await readItem(pending, false)).toBeNull();
  expect(await readItem(pending, true)).toMatchObject({
    id: pending.feedbackId,
    publication: "pending",
  });
  const list = await pending.t.query(
    internal.feedback.api_public_list.listFeedbackByOrganization,
    { includePrivateContext: true, organizationId: pending.organizationId }
  );
  expect(list.items.map((item) => item.id)).toEqual([pending.feedbackId]);
});
test("the admin API approves a pending submission only within its organization", async () => {
  const pending = await submission();
  const { t, feedbackId, organizationId } = pending;
  const otherOrganizationId = await t.run((ctx) =>
    seedOrganization(ctx, { slug: "other" })
  );
  await expect(
    t.mutation(internal.admin_api.feedback.setFeedbackPublication, {
      feedbackId,
      organizationId: otherOrganizationId,
      state: "approved",
    })
  ).rejects.toThrow("Feedback not found");
  await t.mutation(internal.admin_api.feedback.setFeedbackPublication, {
    feedbackId,
    organizationId,
    state: "approved",
  });
  expect(await readItem(pending, false)).toMatchObject({ id: feedbackId });
});
