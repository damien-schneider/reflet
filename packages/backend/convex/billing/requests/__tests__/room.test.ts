/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";
import { PLAN_LIMITS } from "../../plan_limits";
import { roomForRequests } from "../room";
import { usedRequests } from "../used";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const { maxFeedback } = PLAN_LIMITS.pro;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setupPro = async () => {
  const t = setupTest({ stripeSubscriptionStatus: "active" });
  const organizationId = await t.run((ctx) => seedOrganization(ctx));
  const fill = (count: number, request: Partial<Doc<"feedback">> = {}) =>
    t.run(async (ctx) => {
      for (let index = 0; index < count; index++) {
        await seedFeedback(ctx, organizationId, request);
      }
    });
  const room = () => t.run((ctx) => roomForRequests(ctx, organizationId));
  const finish = () => t.finishAllScheduledFunctions(vi.runAllTimers);
  const count = () => t.run((ctx) => ctx.db.query("requestCounts").unique());
  return { count, fill, finish, organizationId, room, t };
};

test("a large plan is counted page by page after the request", async () => {
  const { count, fill, finish, room } = await setupPro();
  await fill(450);
  await fill(210, { isApproved: false, isInternal: true });
  await fill(5, { isApproved: false });

  expect(await room()).toBe(maxFeedback);
  await finish();

  expect((await count())?.requests).toBe(660);
  expect(await room()).toBe(maxFeedback - 660);
});

test("a count is good for a day while there is a lot of room", async () => {
  const { fill, finish, room } = await setupPro();
  await room();
  await finish();
  await fill(3);

  vi.advanceTimersByTime(DAY - MINUTE);
  await room();
  await finish();
  expect(await room()).toBe(maxFeedback);

  vi.advanceTimersByTime(2 * MINUTE);
  await room();
  await finish();
  expect(await room()).toBe(maxFeedback - 3);
});

test("a full plan is counted again soon, so clearing some helps", async () => {
  const { finish, organizationId, room, t } = await setupPro();
  await t.run((ctx) =>
    ctx.db.insert("requestCounts", {
      organizationId,
      requests: maxFeedback,
      startedAt: Date.now(),
    })
  );
  expect(await room()).toBe(0);

  vi.advanceTimersByTime(11 * MINUTE);
  expect(await room()).toBe(1);
  await finish();
  expect(await room()).toBe(maxFeedback);
});

test("counting stops when the workspace is gone", async () => {
  const { finish, organizationId, t } = await setupPro();
  await t.mutation(internal.billing.requests.room.recount, {
    cursor: null,
    organizationId,
    range: 0,
    requests: 0,
  });
  await finish();
  expect(await t.run((ctx) => ctx.db.query("requestCounts").collect())).toEqual(
    []
  );
});

test("the billing page reads the count of a large plan, and counts a small one", async () => {
  const { fill, organizationId, t } = await setupPro();
  const used = (tier: "free" | "pro") =>
    t.run((ctx) => usedRequests(ctx, organizationId, tier));
  await fill(3);
  expect(await used("pro")).toBe(3);

  await t.run((ctx) =>
    ctx.db.insert("requestCounts", {
      organizationId,
      requests: 1200,
      startedAt: Date.now(),
    })
  );

  expect(await used("pro")).toBe(1200);
  expect(await used("free")).toBe(3);
});

test("a workspace that only cleans up reads its new number within a day", async () => {
  const { fill, finish, organizationId, t } = await setupPro();
  await fill(3);
  await t.run((ctx) =>
    ctx.db.insert("requestCounts", {
      organizationId,
      requests: 700,
      startedAt: Date.now(),
    })
  );
  const used = () => t.run((ctx) => usedRequests(ctx, organizationId, "pro"));
  const refresh = async () => {
    await t.mutation(internal.billing.requests.room.refreshCounts, {});
    await finish();
  };

  await refresh();
  expect(await used()).toBe(700);

  vi.advanceTimersByTime(DAY + MINUTE);
  await refresh();
  expect(await used()).toBe(3);
});
