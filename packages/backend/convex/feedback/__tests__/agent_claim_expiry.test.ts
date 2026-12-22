/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import {
  scheduledFunctionNames,
  seedFeedback,
  seedOrganization,
} from "../../test.fixtures";
import type { TestContext } from "../../test.helpers";
import { SCHEDULER_SLACK_MS, setupTest } from "../../test.helpers";
import { CLAIM_TTL_MS } from "../agent_queue";

const AGENT = "claude@laptop";

async function seedColumn(
  t: TestContext,
  organizationId: Id<"organizations">,
  overrides: Partial<Doc<"organizationStatuses">> = {}
) {
  return await t.run((ctx) =>
    ctx.db.insert("organizationStatuses", {
      color: "blue",
      createdAt: Date.now(),
      name: "Next up",
      order: 0,
      organizationId,
      semanticStatus: "planned",
      updatedAt: Date.now(),
      ...overrides,
    })
  );
}

async function setup(overrides: Partial<Doc<"feedback">> = {}) {
  const t = setupTest();
  const organizationId = await t.run((ctx) => seedOrganization(ctx));
  const columnId = await seedColumn(t, organizationId);
  const feedbackId = await t.run((ctx) =>
    seedFeedback(ctx, organizationId, {
      organizationStatusId: columnId,
      status: "planned",
      ...overrides,
    })
  );
  const feedback = async () => {
    const item = await t.run((ctx) => ctx.db.get(feedbackId));
    if (!item) {
      throw new Error("Feedback not found");
    }
    return item;
  };
  const claim = (claimedBy = AGENT) =>
    t.mutation(internal.feedback.agent_queue.claimFeedback, {
      claimedBy,
      feedbackId,
      organizationId,
    });
  const passTime = async (ms: number) => {
    vi.advanceTimersByTime(ms + SCHEDULER_SLACK_MS);
    await t.finishInProgressScheduledFunctions();
  };
  const logs = (action: string) =>
    t.run(async (ctx) => {
      const rows = await ctx.db
        .query("activityLogs")
        .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
        .collect();
      return rows
        .filter((row) => row.action === action)
        .map((row) => ({
          authorId: row.authorId,
          details: JSON.parse(row.details ?? "{}"),
        }));
    });
  const queueTitles = async () => {
    const items = await t.query(internal.feedback.agent_queue.nextFeedback, {
      organizationId,
    });
    return items.map((item) => item.title);
  };
  return {
    claim,
    columnId,
    feedback,
    feedbackId,
    logs,
    organizationId,
    passTime,
    queueTitles,
    t,
  };
}

describe("claim expiry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("a claim that runs out goes back to its stage and to the queue", async () => {
    const { claim, columnId, feedback, logs, passTime, queueTitles } =
      await setup({ title: "Export to CSV" });
    await claim();
    expect((await feedback()).status).toBe("in_progress");
    expect(await queueTitles()).toEqual([]);

    await passTime(CLAIM_TTL_MS);

    const item = await feedback();
    expect(item.status).toBe("planned");
    expect(item.organizationStatusId).toBe(columnId);
    expect(item.claimedAt).toBeUndefined();
    expect(item.claimedBy).toBeUndefined();
    expect(await queueTitles()).toEqual(["Export to CSV"]);
    expect(await logs("claim_expired")).toMatchObject([
      { authorId: "system", details: { claimedBy: AGENT } },
    ]);
  });

  test("a renewed claim keeps its two hours from the renewal", async () => {
    const { claim, feedback, passTime } = await setup();
    await claim();
    await passTime(CLAIM_TTL_MS / 2);
    await claim();

    await passTime(CLAIM_TTL_MS / 2);
    expect(await feedback()).toMatchObject({
      claimedBy: AGENT,
      status: "in_progress",
    });

    await passTime(CLAIM_TTL_MS / 2);
    expect((await feedback()).status).toBe("planned");
    expect((await feedback()).claimedBy).toBeUndefined();
  });

  test("a finished request stays finished", async () => {
    const { claim, feedback, feedbackId, logs, passTime, t } = await setup();
    await claim();
    await t.run((ctx) =>
      ctx.db.patch(feedbackId, {
        claimedAt: undefined,
        claimedBy: undefined,
        status: "completed",
      })
    );

    await passTime(CLAIM_TTL_MS);

    expect((await feedback()).status).toBe("completed");
    expect(await logs("claim_expired")).toEqual([]);
  });

  test("a stage the team chose since the claim is kept", async () => {
    const { claim, feedback, feedbackId, organizationId, passTime, t } =
      await setup();
    await claim();
    const reviewId = await seedColumn(t, organizationId, {
      name: "Review",
      order: 1,
      semanticStatus: "under_review",
    });
    await t.run(async (ctx) => {
      await ctx.db.patch(feedbackId, {
        organizationStatusId: reviewId,
        status: "under_review",
      });
      await ctx.db.insert("activityLogs", {
        action: "status_changed",
        authorId: "user_admin",
        createdAt: Date.now(),
        details: JSON.stringify({
          newStatus: "under_review",
          oldStatus: "in_progress",
          source: "user",
        }),
        feedbackId,
        organizationId,
      });
    });

    await passTime(CLAIM_TTL_MS);

    const item = await feedback();
    expect(item.organizationStatusId).toBe(reviewId);
    expect(item.claimedBy).toBeUndefined();
  });

  test("a move that isn’t in the activity log yet is kept too", async () => {
    const { claim, feedback, feedbackId, passTime, t } = await setup();
    await claim();
    await t.run((ctx) => ctx.db.patch(feedbackId, { status: "completed" }));

    await passTime(CLAIM_TTL_MS);

    expect((await feedback()).status).toBe("completed");
  });

  test("a deleted column falls back to one with the same meaning", async () => {
    const { claim, columnId, feedback, organizationId, passTime, t } =
      await setup();
    await claim();
    await t.run((ctx) => ctx.db.delete(columnId));
    const replacementId = await seedColumn(t, organizationId, {
      name: "Planned",
    });

    await passTime(CLAIM_TTL_MS);

    expect(await feedback()).toMatchObject({
      organizationStatusId: replacementId,
      status: "planned",
    });
  });

  test("an open pull request holds the claim past its two hours", async () => {
    const { claim, feedback, feedbackId, passTime, t } = await setup();
    await claim();
    await t.run((ctx) =>
      ctx.db.patch(feedbackId, {
        linkedPullRequest: {
          number: 12,
          state: "open",
          updatedAt: Date.now(),
          url: "https://github.com/acme/app/pull/12",
        },
      })
    );

    await passTime(CLAIM_TTL_MS);

    expect(await feedback()).toMatchObject({
      claimedBy: AGENT,
      status: "in_progress",
    });
    await expect(claim("other-agent")).rejects.toThrow("already claimed");
  });

  test("a comment left by the agent means the work landed", async () => {
    const { claim, feedback, feedbackId, logs, organizationId, passTime, t } =
      await setup();
    await claim();
    await passTime(1000);
    await t.mutation(internal.admin_api.comments.createComment, {
      body: "Done in v2.4",
      feedbackId,
      organizationId,
    });

    await passTime(CLAIM_TTL_MS);

    const item = await feedback();
    expect(item.status).toBe("in_progress");
    expect(item.claimedBy).toBeUndefined();
    expect(await logs("claim_expired")).toEqual([]);
    expect(await logs("claim_landed")).toHaveLength(1);
  });

  test("a deleted request only loses its claim", async () => {
    const { claim, feedback, feedbackId, passTime, t } = await setup();
    await claim();
    await t.run((ctx) => ctx.db.patch(feedbackId, { deletedAt: Date.now() }));

    await passTime(CLAIM_TTL_MS);

    const item = await feedback();
    expect(item.status).toBe("in_progress");
    expect(item.claimedBy).toBeUndefined();
  });

  test("the author hears about the first claim only", async () => {
    const { claim, passTime, t } = await setup({ authorId: "user_author" });
    const notices = () =>
      t.run((ctx) => ctx.db.query("notifications").collect());
    await claim();
    await passTime(CLAIM_TTL_MS);
    await claim("other-agent");

    expect(await notices()).toHaveLength(1);
  });

  test("integrations are told the stage went back", async () => {
    const { claim, organizationId, passTime, t } = await setup();
    await t.run((ctx) =>
      ctx.db.insert("organizationWebhooks", {
        consecutiveFailures: 0,
        createdAt: Date.now(),
        events: ["feedback.status_changed"],
        isActive: true,
        organizationId,
        secret: "secret",
        updatedAt: Date.now(),
        url: "https://hooks.example.com/reflet",
      })
    );
    await claim();
    await passTime(CLAIM_TTL_MS);

    const deliveries = await t.run((ctx) =>
      ctx.db.query("webhookDeliveries").collect()
    );
    expect(deliveries).toHaveLength(2);
  });
});

describe("claims made before expiry was scheduled", () => {
  test("the sweep returns lapsed claims and leaves live ones", async () => {
    const t = setupTest();
    const seeded = await t.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx);
      const claimedAt = Date.now() - CLAIM_TTL_MS - 60_000;
      const lapsed: Id<"feedback">[] = [];
      for (let index = 0; index < 60; index++) {
        const feedbackId = await seedFeedback(ctx, organizationId, {
          claimedAt: claimedAt - index,
          claimedBy: AGENT,
          status: "in_progress",
        });
        await ctx.db.insert("activityLogs", {
          action: "status_changed",
          authorId: `agent:${AGENT}`,
          createdAt: claimedAt,
          details: JSON.stringify({
            newStatus: "in_progress",
            oldStatus: "open",
            source: "agent",
          }),
          feedbackId,
          organizationId,
        });
        lapsed.push(feedbackId);
      }
      const live = await seedFeedback(ctx, organizationId, {
        claimedAt: Date.now(),
        claimedBy: AGENT,
        status: "in_progress",
      });
      return { lapsed, live };
    });

    await t.mutation(internal.feedback.agent_claim_expiry.releaseLapsed, {});
    const names = await t.run((ctx) => scheduledFunctionNames(ctx));
    expect(names.some((name) => name.includes("releaseLapsed"))).toBe(true);
    await vi.waitFor(async () => {
      await t.finishInProgressScheduledFunctions();
      const items = await t.run((ctx) =>
        Promise.all(seeded.lapsed.map((id) => ctx.db.get(id)))
      );
      expect(items.every((item) => item?.status === "open")).toBe(true);
      expect(items.every((item) => item?.claimedBy === undefined)).toBe(true);
    });

    const live = await t.run((ctx) => ctx.db.get(seeded.live));
    expect(live?.claimedBy).toBe(AGENT);
  });
});
