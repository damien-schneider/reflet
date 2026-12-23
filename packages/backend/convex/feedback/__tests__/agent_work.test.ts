/// <reference types="vite/client" />
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { SCHEDULER_SLACK_MS, setupTest } from "../../test.helpers";
import { CLAIM_TTL_MS } from "../agent_queue";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };
const AGENT = "claude@laptop";

async function setup() {
  const t = setupTest({ authUsers: [ADMIN, MEMBER, OUTSIDER] });
  const { organizationId, otherOrganizationId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    const otherId = await seedOrganization(ctx, { slug: "other" });
    for (const [userId, role, id] of [
      [ADMIN._id, "admin", orgId],
      [MEMBER._id, "member", orgId],
      [OUTSIDER._id, "owner", otherId],
    ] as const) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: id,
        role,
        userId,
      });
    }
    return { organizationId: orgId, otherOrganizationId: otherId };
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });
  const add = (overrides: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, overrides));
  const claim = (
    feedbackId: Awaited<ReturnType<typeof add>>,
    claimedBy = AGENT
  ) =>
    t.mutation(internal.feedback.agent_queue.claimFeedback, {
      claimedBy,
      feedbackId,
      organizationId,
    });
  const list = (user = MEMBER) =>
    as(user).query(api.feedback.agent_work.list, { organizationId });
  return { add, as, claim, list, organizationId, otherOrganizationId, t };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("agent_work.list", () => {
  test("shows who holds what, and until when", async () => {
    const { add, claim, list } = await setup();
    const feedbackId = await add({ priority: "high", title: "Export" });
    await claim(feedbackId);

    const work = await list();

    expect(work.claimed).toHaveLength(1);
    const [claimed] = work.claimed;
    expect(claimed).toMatchObject({
      claimedBy: AGENT,
      feedbackId,
      priority: "high",
      pullRequest: null,
      title: "Export",
    });
    expect(claimed?.expiresAt).toBe((claimed?.claimedAt ?? 0) + CLAIM_TTL_MS);
  });

  test("a claim waiting for a review has no end time", async () => {
    const { add, list } = await setup();
    await add({
      claimedAt: Date.now() - CLAIM_TTL_MS * 2,
      claimedBy: AGENT,
      linkedPullRequest: {
        number: 7,
        state: "open",
        updatedAt: Date.now(),
        url: "https://github.com/acme/app/pull/7",
      },
      status: "in_progress",
    });

    const { claimed } = await list();
    expect(claimed[0]).toMatchObject({
      expiresAt: null,
      pullRequest: { number: 7, url: "https://github.com/acme/app/pull/7" },
    });
  });

  test("lists the next five in the order agents get them", async () => {
    const { add, list, organizationId, t } = await setup();
    await add({ title: "plain" });
    await add({ title: "voted", voteCount: 9 });
    await add({ priority: "critical", title: "critical" });
    await add({ priority: "low", title: "low" });
    await add({ priority: "high", title: "high" });
    await add({ createdAt: Date.now() + 10, title: "newest" });
    await add({ status: "completed", title: "done" });

    const { next } = await list();

    expect(next.map((item) => item.title)).toEqual([
      "critical",
      "high",
      "low",
      "voted",
      "plain",
    ]);
    const agentView = await t.query(
      internal.feedback.agent_queue.nextFeedback,
      { limit: 5, organizationId }
    );
    expect(next.map((item) => item.feedbackId)).toEqual(
      agentView.map((item) => item.id)
    );
  });

  test("lists what agents finished, closed and let go this week", async () => {
    vi.useFakeTimers();
    const { add, claim, list, organizationId, t } = await setup();
    const shipped = await add({ title: "shipped" });
    const closed = await add({ title: "closed" });
    const lapsed = await add({ title: "lapsed" });
    const byHand = await add({ title: "by hand" });
    await claim(lapsed);
    vi.advanceTimersByTime(CLAIM_TTL_MS + SCHEDULER_SLACK_MS);
    await t.finishInProgressScheduledFunctions();

    await claim(shipped);
    await claim(closed);
    await t.run(async (ctx) => {
      const { changeFeedbackStatus } = await import("../status_change");
      for (const [feedbackId, status] of [
        [shipped, "completed"],
        [closed, "closed"],
        [byHand, "completed"],
      ] as const) {
        const feedback = await ctx.db.get(feedbackId);
        if (feedback) {
          await changeFeedbackStatus(ctx, feedback, {
            actorId: "system",
            details:
              feedbackId === shipped
                ? { prNumber: 7, prUrl: "https://github.com/acme/app/pull/7" }
                : undefined,
            source: "github",
            status,
          });
          vi.advanceTimersByTime(1000);
        }
      }
    });

    const { recent } = await list();
    expect(
      recent.map(({ agent, kind, prNumber, title }) => ({
        agent,
        kind,
        prNumber,
        title,
      }))
    ).toEqual([
      { agent: AGENT, kind: "closed", prNumber: null, title: "closed" },
      { agent: AGENT, kind: "shipped", prNumber: 7, title: "shipped" },
      { agent: AGENT, kind: "expired", prNumber: null, title: "lapsed" },
    ]);

    vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);
    expect((await list()).recent).toEqual([]);
    expect(organizationId).toBeDefined();
  });

  test("is for members of the organization only", async () => {
    const { add, claim, list, organizationId, t } = await setup();
    await claim(await add());

    expect(
      await t.query(api.feedback.agent_work.list, { organizationId })
    ).toEqual({ claimed: [], next: [], recent: [] });
    expect(await list(OUTSIDER)).toEqual({ claimed: [], next: [], recent: [] });
  });

  test("never shows another organization’s work", async () => {
    const { list, otherOrganizationId, t } = await setup();
    await t.run((ctx) =>
      seedFeedback(ctx, otherOrganizationId, {
        claimedAt: Date.now(),
        claimedBy: AGENT,
      })
    );
    const work = await list();
    expect(work.claimed).toEqual([]);
    expect(work.next).toEqual([]);
  });
});

describe("agent_work.releaseClaim", () => {
  test("an admin puts a claimed request back in the queue", async () => {
    const { add, as, claim, list } = await setup();
    const feedbackId = await add({ status: "under_review" });
    await claim(feedbackId);

    const released = await as(ADMIN).mutation(
      api.feedback.agent_work.releaseClaim,
      { feedbackId }
    );

    expect(released).toBe(true);
    const work = await list();
    expect(work.claimed).toEqual([]);
    expect(work.next.map((item) => item.feedbackId)).toEqual([feedbackId]);
    expect(work.recent.map((item) => item.kind)).toEqual(["released"]);
  });

  test("does nothing when the claim is already gone", async () => {
    const { add, as, list } = await setup();
    const feedbackId = await add();
    expect(
      await as(ADMIN).mutation(api.feedback.agent_work.releaseClaim, {
        feedbackId,
      })
    ).toBe(false);
    expect((await list()).recent).toEqual([]);
  });

  test("members and outsiders can’t", async () => {
    const { add, as, claim, list } = await setup();
    const feedbackId = await add();
    await claim(feedbackId);
    for (const user of [MEMBER, OUTSIDER]) {
      await expect(
        as(user).mutation(api.feedback.agent_work.releaseClaim, { feedbackId })
      ).rejects.toThrow();
    }
    expect((await list()).claimed).toHaveLength(1);
  });
});
