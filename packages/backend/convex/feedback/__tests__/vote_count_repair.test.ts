/// <reference types="vite/client" />
import { afterEach, expect, test, vi } from "vitest";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { setupTest } from "../../test.helpers";

const insertOrg = async (ctx: MutationCtx): Promise<Id<"organizations">> =>
  await ctx.db.insert("organizations", {
    createdAt: Date.now(),
    isPublic: true,
    name: "Acme",
    slug: "acme",
    subscriptionStatus: "none",
    subscriptionTier: "free",
  });

const insertFeedback = async (
  ctx: MutationCtx,
  options: { organizationId: Id<"organizations">; voteCount: number }
): Promise<Id<"feedback">> =>
  await ctx.db.insert("feedback", {
    commentCount: 0,
    createdAt: Date.now(),
    description: "",
    isApproved: true,
    isPinned: false,
    organizationId: options.organizationId,
    status: "open",
    title: "Dark mode",
    updatedAt: Date.now(),
    voteCount: options.voteCount,
  });

afterEach(() => {
  vi.useRealTimers();
});

test("recomputes drifted vote counts from the votes and is safe to re-run", async () => {
  const t = setupTest();
  const { drifted, accurate } = await t.run(async (ctx) => {
    const organizationId = await insertOrg(ctx);
    const driftedId = await insertFeedback(ctx, {
      organizationId,
      voteCount: 4,
    });
    const voteTypes = ["upvote", "upvote", "downvote"] as const;
    for (const [index, voteType] of voteTypes.entries()) {
      await ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId: driftedId,
        userId: `user_${index}`,
        voteType,
      });
    }
    const accurateId = await insertFeedback(ctx, {
      organizationId,
      voteCount: 0,
    });
    return { accurate: accurateId, drifted: driftedId };
  });

  const repair = internal.feedback.vote_count_repair.repairVoteCounts;
  expect(await t.mutation(repair, { cursor: null })).toEqual({
    isDone: true,
    repaired: 1,
  });
  expect(await t.mutation(repair, { cursor: null })).toEqual({
    isDone: true,
    repaired: 0,
  });

  const counts = await t.run(async (ctx) => ({
    accurate: (await ctx.db.get(accurate))?.voteCount,
    drifted: (await ctx.db.get(drifted))?.voteCount,
  }));
  expect(counts).toEqual({ accurate: 0, drifted: 1 });
});

test("continues past the first page until every feedback is repaired", async () => {
  vi.useFakeTimers();
  const t = setupTest();
  await t.run(async (ctx) => {
    const organizationId = await insertOrg(ctx);
    for (let index = 0; index < 101; index += 1) {
      await insertFeedback(ctx, { organizationId, voteCount: 7 });
    }
  });

  const firstPage = await t.mutation(
    internal.feedback.vote_count_repair.repairVoteCounts,
    { cursor: null }
  );
  await t.finishAllScheduledFunctions(vi.runAllTimers);

  expect(firstPage.isDone).toBe(false);
  const stale = await t.run(
    async (ctx) =>
      (await ctx.db.query("feedback").collect()).filter(
        (feedback) => feedback.voteCount !== 0
      ).length
  );
  expect(stale).toBe(0);
});
