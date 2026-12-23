/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";

const DAY_MS = 86_400_000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const setup = async (action: "archive" | "close") => {
  const t = setupTest({ maxDocumentsRead: 1000 });
  const organizationId = await t.run((ctx) =>
    seedOrganization(ctx, {
      staleFeedbackSettings: { action, daysInactive: 30, enabled: true },
    })
  );
  const addMany = (count: number, request: Partial<Doc<"feedback">>) =>
    t.run(async (ctx) => {
      for (let index = 0; index < count; index++) {
        await seedFeedback(ctx, organizationId, request);
      }
    });
  const runDailyJob = async () => {
    await t.mutation(internal.feedback.stale.archiveStaleFeedback, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };
  const count = (matches: (request: Doc<"feedback">) => boolean) =>
    t.run(async (ctx) => {
      let found = 0;
      for (const status of ["open", "closed", "planned"] as const) {
        const requests = await ctx.db
          .query("feedback")
          .withIndex("by_org_status", (q) =>
            q.eq("organizationId", organizationId).eq("status", status)
          )
          .take(300);
        found += requests.filter(matches).length;
      }
      return found;
    });
  return { addMany, count, runDailyJob, t };
};

const old = Date.now() - 60 * DAY_MS;

test.each([
  ["archive", (request: Doc<"feedback">) => request.deletedAt !== undefined],
  ["close", (request: Doc<"feedback">) => request.status === "closed"],
] as const)(
  "the daily job goes through every old request in batches: %s",
  async (action, isDone) => {
    const { addMany, count, runDailyJob } = await setup(action);
    await addMany(130, { updatedAt: old });
    await addMany(5, { isMerged: true, updatedAt: old });
    await addMany(5, { status: "planned", updatedAt: old });
    await addMany(5, {});

    await runDailyJob();

    expect(await count(isDone)).toBe(130);
  }
);

test("requests that are not old are not even read", async () => {
  const { addMany, count, runDailyJob } = await setup("close");
  await addMany(1500, {});
  await addMany(3, { updatedAt: old });

  await runDailyJob();

  expect(await count(({ status }) => status === "closed")).toBe(3);
});

test("reaches a workspace behind many others", async () => {
  const { addMany, count, runDailyJob, t } = await setup("close");
  await addMany(1, { updatedAt: old });
  const lastId = await t.run(async (ctx) => {
    for (let index = 0; index < 240; index++) {
      await seedOrganization(ctx, { slug: `other-${index}` });
    }
    const organizationId = await seedOrganization(ctx, {
      slug: "last",
      staleFeedbackSettings: {
        action: "close",
        daysInactive: 30,
        enabled: true,
      },
    });
    return await seedFeedback(ctx, organizationId, { updatedAt: old });
  });

  await runDailyJob();

  expect(await count(({ status }) => status === "closed")).toBe(1);
  expect((await t.run((ctx) => ctx.db.get(lastId)))?.status).toBe("closed");
});
