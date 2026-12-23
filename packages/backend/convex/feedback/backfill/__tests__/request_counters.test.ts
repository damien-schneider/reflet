/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  CUSTOMER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "../../__tests__/workspace.fixtures";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const backfill = async () => {
    await t.mutation(internal.feedback.backfill.request_counters.run, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };
  const vote = (
    feedbackId: Id<"feedback">,
    voter: { externalUserId: Id<"externalUsers"> } | { userId: string },
    voteType: "downvote" | "upvote" = "upvote"
  ) =>
    t.run((ctx) =>
      ctx.db.insert("feedbackVotes", {
        createdAt: 1,
        feedbackId,
        voteType,
        ...voter,
      })
    );
  return { ...workspace, backfill, organizationId, vote };
};

test("removes what an old merge counted twice, and changes nothing the second time", async () => {
  const { backfill, organizationId, t, vote } = await setup();
  const ann = await seedExternalUser(t, organizationId);
  const feedbackId = await t.run((ctx) =>
    seedFeedback(ctx, organizationId, { voteCount: 2 })
  );
  await vote(feedbackId, { externalUserId: ann });
  await vote(feedbackId, { externalUserId: ann });
  await vote(feedbackId, { userId: "u1" });
  await vote(feedbackId, { userId: "u2" }, "downvote");
  await t.run(async (ctx) => {
    for (const createdAt of [1, 2]) {
      await ctx.db.insert("feedbackSubscriptions", {
        createdAt,
        externalUserId: ann,
        feedbackId,
      });
    }
  });

  await backfill();
  const settled = await requestDoc(t, feedbackId);
  expect(settled).toMatchObject({
    downvoteCount: 1,
    upvoteCount: 2,
    voteCount: 1,
  });
  const rows = await t.run(async (ctx) => ({
    follows: (await ctx.db.query("feedbackSubscriptions").collect()).length,
    votes: (await ctx.db.query("feedbackVotes").collect()).length,
  }));
  expect(rows).toEqual({ follows: 1, votes: 3 });

  await backfill();
  expect(await requestDoc(t, feedbackId)).toEqual(settled);
});

test("reaches every request and finds their first answers", async () => {
  const { backfill, organizationId, t } = await setup();
  const ids = await t.run(async (ctx) => {
    const created: Id<"feedback">[] = [];
    for (let index = 0; index < 12; index += 1) {
      created.push(
        await seedFeedback(ctx, organizationId, {
          authorId: CUSTOMER._id,
          commentCount: 1,
        })
      );
    }
    for (const feedbackId of created) {
      await ctx.db.insert("comments", {
        authorId: ADMIN._id,
        body: "On it",
        createdAt: 77,
        feedbackId,
        isOfficial: false,
        updatedAt: 77,
      });
    }
    return created;
  });

  await backfill();
  for (const feedbackId of ids) {
    expect(await requestDoc(t, feedbackId)).toMatchObject({
      downvoteCount: 0,
      firstAnsweredAt: 77,
      upvoteCount: 0,
    });
  }
});

test("keeps a count that its votes do not explain", async () => {
  const { backfill, organizationId, t } = await setup();
  const feedbackId = await t.run((ctx) =>
    seedFeedback(ctx, organizationId, { voteCount: 40 })
  );
  await backfill();
  expect(await requestDoc(t, feedbackId)).toMatchObject({
    downvoteCount: 0,
    upvoteCount: 40,
    voteCount: 40,
  });
});
