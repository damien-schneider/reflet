/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import type { TestContext } from "../../test.helpers";
import { setupTest } from "../../test.helpers";

const VOTER = { _id: "user_voter", email: "voter@else.test", name: "Vera" };

const signIn = (t: TestContext) =>
  t.withIdentity({ sessionId: VOTER._id, subject: VOTER._id });

const countersOf = (t: TestContext, feedbackId: Id<"feedback">) =>
  t.run(async (ctx) => {
    const feedback = await ctx.db.get(feedbackId);
    return {
      against: feedback?.downvoteCount,
      for: feedback?.upvoteCount,
      total: feedback?.voteCount,
    };
  });

const seedExternalUser = (
  t: TestContext,
  organizationId: Id<"organizations">
) =>
  t.run((ctx) =>
    ctx.db.insert("externalUsers", {
      createdAt: Date.now(),
      externalId: "ann",
      lastSeenAt: Date.now(),
      name: "Ann",
      organizationId,
    })
  );

test("a vote keeps for, against and the total in step", async () => {
  const t = setupTest({ authUsers: [VOTER] });
  const feedbackId = await t.run(async (ctx) =>
    seedFeedback(ctx, await seedOrganization(ctx), {
      downvoteCount: 1,
      upvoteCount: 3,
      voteCount: 2,
    })
  );
  const vote = (voteType: "downvote" | "upvote") =>
    signIn(t).mutation(api.feedback.votes.toggle, { feedbackId, voteType });

  await vote("upvote");
  expect(await countersOf(t, feedbackId)).toEqual({
    against: 1,
    for: 4,
    total: 3,
  });
  await vote("downvote");
  expect(await countersOf(t, feedbackId)).toEqual({
    against: 2,
    for: 3,
    total: 1,
  });
  await vote("downvote");
  expect(await countersOf(t, feedbackId)).toEqual({
    against: 1,
    for: 3,
    total: 2,
  });
});

test("the first vote on an older request settles its missing counters", async () => {
  const t = setupTest({ authUsers: [VOTER] });
  const feedbackId = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const id = await seedFeedback(ctx, organizationId, { voteCount: 1 });
    for (const [userId, voteType] of [
      ["user_a", "upvote"],
      ["user_b", "upvote"],
      ["user_c", "downvote"],
    ] as const) {
      await ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId: id,
        userId,
        voteType,
      });
    }
    return id;
  });

  await signIn(t).mutation(api.feedback.votes.toggle, {
    feedbackId,
    voteType: "upvote",
  });

  expect(await countersOf(t, feedbackId)).toEqual({
    against: 1,
    for: 3,
    total: 2,
  });
});

test("a widget user left with two votes by an old merge can still vote, and ends with one", async () => {
  const t = setupTest();
  const organizationId = await t.run((ctx) => seedOrganization(ctx));
  const externalUserId = await seedExternalUser(t, organizationId);
  const feedbackId = await t.run(async (ctx) => {
    const id = await seedFeedback(ctx, organizationId, { voteCount: 2 });
    for (const createdAt of [1, 2]) {
      await ctx.db.insert("feedbackVotes", {
        createdAt,
        externalUserId,
        feedbackId: id,
        voteType: "upvote",
      });
      await ctx.db.insert("feedbackSubscriptions", {
        createdAt,
        externalUserId,
        feedbackId: id,
      });
    }
    return id;
  });
  const actor = {
    externalUserId,
    feedbackId,
    hasPrivateAccess: false,
    organizationId,
  };

  expect(
    await t.query(internal.feedback.api_public_list.getFeedbackByOrganization, {
      externalUserId,
      feedbackId,
      organizationId,
    })
  ).toMatchObject({ hasVoted: true, isSubscribed: true });
  expect(
    await t.mutation(
      internal.feedback.api_public_write.voteFeedbackByOrganization,
      { ...actor, voteType: "downvote" }
    )
  ).toEqual({ voteCount: -1, voted: true });
  expect(
    await t.mutation(
      internal.feedback.api_public_write.subscribeFeedbackByOrganization,
      actor
    )
  ).toEqual({ alreadySubscribed: true, subscribed: true });
  expect(
    await t.mutation(
      internal.feedback.api_public_write.unsubscribeFeedbackByOrganization,
      actor
    )
  ).toEqual({ unsubscribed: true });

  const left = await t.run(async (ctx) => ({
    follows: await ctx.db.query("feedbackSubscriptions").collect(),
    votes: await ctx.db.query("feedbackVotes").collect(),
  }));
  expect(left.follows).toEqual([]);
  expect(left.votes).toHaveLength(1);
});

test("a request that was merged or deleted takes no more votes", async () => {
  const t = setupTest({ authUsers: [VOTER] });
  const organizationId = await t.run((ctx) => seedOrganization(ctx));
  const externalUserId = await seedExternalUser(t, organizationId);
  const [merged, deleted] = await t.run(async (ctx) => {
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "member",
      userId: VOTER._id,
    });
    const kept = await seedFeedback(ctx, organizationId);
    return [
      await seedFeedback(ctx, organizationId, {
        isMerged: true,
        mergedIntoId: kept,
      }),
      await seedFeedback(ctx, organizationId, { deletedAt: Date.now() }),
    ];
  });

  for (const feedbackId of [merged, deleted]) {
    await expect(
      signIn(t).mutation(api.feedback.votes.toggle, {
        feedbackId,
        voteType: "upvote",
      })
    ).rejects.toThrow(/no longer exists|was merged into another one/);
  }
  await expect(
    t.mutation(internal.feedback.api_public_write.voteFeedbackByOrganization, {
      externalUserId,
      feedbackId: merged,
      hasPrivateAccess: false,
      organizationId,
    })
  ).rejects.toThrow(/no longer exists|was merged into another one/);
  expect(await t.run((ctx) => ctx.db.query("feedbackVotes").collect())).toEqual(
    []
  );
});
