/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { applyRecordedTriage, seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "../workspace.fixtures";
import {
  seedMilestone,
  seedPair,
  seedRelease,
} from "./linked_records.fixtures";

const setup = async (overrides: Partial<Doc<"feedback">> = {}) => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const request = (fields: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, fields));
  const feedbackId = await request({ authorId: CUSTOMER._id, ...overrides });
  const detailFor = (
    viewer: typeof workspace.member | typeof workspace.t,
    id = feedbackId
  ) => viewer.query(api.feedback.queries.get, { id });
  return { ...workspace, detailFor, feedbackId, request };
};

describe("who asked", () => {
  test("a customer known through the widget, with company and trust", async () => {
    const { detailFor, member, organizationId, request, t } = await setup();
    const externalUserId = await seedExternalUser(t, organizationId, {
      email: "ann@customer.test",
      metadata: { company: { name: "Northwind" } },
      name: "Ann",
    });
    const id = await request({
      context: { sdkVersion: "0.4.1" },
      externalUserId,
      source: "api",
    });

    expect(await detailFor(member, id)).toMatchObject({
      askedFrom: "widget",
      author: {
        company: "Northwind",
        email: "ann@customer.test",
        kind: "customer",
        name: "Ann",
        trust: "named",
      },
      isAuthor: false,
    });
    const visitor = await detailFor(t, id);
    expect(visitor).toMatchObject({
      askedFrom: null,
      author: { company: null, kind: "customer", name: "Ann", trust: null },
      isAuthor: false,
    });
    expect(JSON.stringify(visitor)).not.toContain("ann@customer.test");
  });

  test("the customer sees their own request as theirs", async () => {
    const { customer, detailFor } = await setup();
    expect(await detailFor(customer)).toMatchObject({
      isAuthor: true,
      isMember: false,
      role: null,
    });
  });
});

describe("what the team sees", () => {
  test("stage age, decision, milestones, release and similar request", async () => {
    const { admin, detailFor, feedbackId, member, organizationId, request, t } =
      await setup({ assigneeId: MEMBER._id });
    await admin.mutation(api.feedback.mutations.update, {
      id: feedbackId,
      status: "planned",
    });
    await member.mutation(api.feedback.decision.save, {
      decision: "January, after the export work",
      feedbackId,
    });
    const other = await request({ title: "Night mode", voteCount: 3 });
    const feedback = await requestDoc(t, feedbackId);
    await t.run(async (ctx) => {
      await seedMilestone(ctx, organizationId, { holds: [feedbackId] });
      await seedRelease(ctx, feedback, { title: "Draft notes" });
      await seedPair(ctx, feedback, other);
    });

    const detail = await detailFor(member);
    expect(detail).toMatchObject({
      askedFrom: "portal",
      assignee: { id: MEMBER._id, name: MEMBER.name },
      decision: "January, after the export work",
      decisionAuthor: { id: MEMBER._id, name: MEMBER.name },
      isWaiting: false,
      milestones: [{ name: "January" }],
      publication: "approved",
      release: { publishedAt: null, title: "Draft notes" },
      role: "member",
      similarTo: { feedbackId: other, title: "Night mode", voteCount: 3 },
    });
    expect(detail?.stageSince).toBeGreaterThanOrEqual(feedback.createdAt);
    expect(detail?.organization).not.toHaveProperty("stripeCustomerId");
  });

  test("nothing of it reaches visitors, not even the draft release", async () => {
    const { customer, detailFor, feedbackId, organizationId, t } = await setup({
      addedBy: ADMIN._id,
      assigneeId: MEMBER._id,
      claimedAt: Date.now(),
      claimedBy: "Claude",
      decision: "Not before January",
      decisionUpdatedAt: 1,
      decisionUpdatedBy: ADMIN._id,
    });
    const feedback = await requestDoc(t, feedbackId);
    await t.run(async (ctx) => {
      await seedMilestone(ctx, organizationId, {
        holds: [feedbackId],
        isPublic: false,
      });
      await seedRelease(ctx, feedback);
    });

    for (const viewer of [t, customer]) {
      const detail = await detailFor(viewer);
      expect(detail).toMatchObject({
        addedBy: null,
        askedFrom: null,
        assignee: null,
        claim: null,
        decisionAuthor: null,
        isWaiting: false,
        lastClaim: null,
        mergedIn: [],
        milestones: [],
        publication: null,
        release: null,
        similarTo: null,
        stageSince: null,
        triage: null,
      });
      for (const key of ["decision", "claimedBy", "firstAnsweredAt"]) {
        expect(detail).not.toHaveProperty(key);
      }
    }
  });

  test("a published release is there for everybody", async () => {
    const { detailFor, feedbackId, t } = await setup({ status: "completed" });
    const feedback = await requestDoc(t, feedbackId);
    await t.run(async (ctx) => {
      await seedRelease(ctx, feedback, { publishedAt: 5, version: "2.1" });
      await seedRelease(ctx, feedback, { title: "Later draft" });
    });
    expect((await detailFor(t))?.release).toMatchObject({
      publishedAt: 5,
      title: "Winter",
      version: "2.1",
    });
  });

  test("the reason of the last automatic review", async () => {
    const { detailFor, feedbackId, member, t } = await setup({
      isApproved: false,
    });
    expect((await detailFor(member))?.triage).toBeNull();
    await applyRecordedTriage(t, { feedbackId });
    const triage = (await detailFor(member))?.triage;
    expect(triage?.status).toBe("completed");
    expect(triage?.reason).toEqual(expect.any(String));
  });
});

describe("agents on a request", () => {
  test("a live claim, then how the last one ended", async () => {
    const { detailFor, feedbackId, member, organizationId, t } = await setup();
    await t.mutation(internal.feedback.agent_queue.claimFeedback, {
      claimedBy: "Claude",
      feedbackId,
      organizationId,
    });
    const claimed = await detailFor(member);
    expect(claimed?.claim).toMatchObject({
      claimedBy: "Claude",
      expiresAt: (claimed?.claimedAt ?? 0) + 2 * 60 * 60 * 1000,
      pullRequest: null,
    });
    expect(claimed?.lastClaim).toBeNull();

    await t.run((ctx) => ctx.db.patch(feedbackId, { claimedAt: 1 }));
    await t.mutation(internal.feedback.agent_claim_expiry.releaseLapsed, {});
    expect(await detailFor(member)).toMatchObject({
      claim: null,
      lastClaim: { agent: "Claude", how: "expired", pullRequest: null },
    });
  });
});

describe("merged requests", () => {
  test("point both ways, and only to what the viewer may open", async () => {
    const { admin, detailFor, feedbackId, member, request, t } = await setup();
    const target = await request({ isInternal: true, title: "Dark mode" });
    await admin.mutation(api.duplicates.merge.mergeFeedback, {
      sourceFeedbackId: feedbackId,
      targetFeedbackId: target,
    });
    expect((await detailFor(member))?.mergedInto).toEqual({
      _id: target,
      title: "Dark mode",
    });
    expect((await detailFor(member, target))?.mergedIn).toEqual([
      { _id: feedbackId, title: "Draft lost on save" },
    ]);
    expect((await detailFor(t))?.mergedInto ?? null).toBeNull();

    await t.run((ctx) => ctx.db.patch(feedbackId, { deletedAt: Date.now() }));
    expect((await detailFor(member, target))?.mergedIn).toEqual([]);
  });
});
