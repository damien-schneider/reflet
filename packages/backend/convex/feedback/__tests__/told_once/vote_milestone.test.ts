/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { voteMilestoneTitle } from "../../../notifications/told_words";
import { seedFeedback } from "../../../test.fixtures";
import { ADMIN, CUSTOMER, MEMBER, setupWorkspace } from "../workspace.fixtures";

const setup = async (counters: Partial<Doc<"feedback">>) => {
  const { organizationId, t, ...people } = await setupWorkspace();
  const feedbackId = await t.run((ctx) =>
    seedFeedback(ctx, organizationId, {
      authorId: CUSTOMER._id,
      downvoteCount: 0,
      title: "Dark mode",
      upvoteCount: counters.voteCount,
      ...counters,
    })
  );
  const vote = (
    voter: typeof people.member,
    voteType: "downvote" | "upvote" = "upvote"
  ) => voter.mutation(api.feedback.votes.toggle, { feedbackId, voteType });
  const told = () =>
    t.run(async (ctx) =>
      (await ctx.db.query("notifications").collect()).map(({ title }) => title)
    );
  return { ...people, feedbackId, t, told, vote };
};

const reached = (votes: number) => voteMilestoneTitle(votes);

describe("the vote milestone notification", () => {
  test("is not repeated when a vote is taken back and given again", async () => {
    const { member, outsider, told, vote } = await setup({ voteCount: 9 });

    await vote(member);
    await vote(member);
    await vote(member);
    await vote(outsider);
    await vote(outsider);
    await vote(member);
    await vote(member);

    expect(await told()).toEqual([reached(10)]);
  });

  test("is sent for the next milestone", async () => {
    const { feedbackId, member, outsider, t, told, vote } = await setup({
      voteCount: 9,
    });
    await vote(member);
    await t.run((ctx) =>
      ctx.db.patch(feedbackId, { upvoteCount: 24, voteCount: 24 })
    );

    await vote(outsider);

    expect(await told()).toEqual([reached(10), reached(25)]);
  });

  test("is not repeated for a request that got there before Reflet kept track", async () => {
    const { member, told, vote } = await setup({ voteCount: 10 });

    await vote(member, "downvote");
    await vote(member, "downvote");

    expect(await told()).toEqual([]);
  });

  test("keeps the new title of a request that went private from its author", async () => {
    const { admin, customer, feedbackId, member, t, told, vote } = await setup({
      voteCount: 9,
    });
    await admin.mutation(api.feedback.publication.setState, {
      feedbackId,
      state: "internal",
    });
    await t.run((ctx) =>
      ctx.db.patch(feedbackId, { title: "Security hole in exports" })
    );
    expect(
      await customer.query(api.feedback.queries.get, { id: feedbackId })
    ).toBeNull();

    await vote(member);

    expect(await told()).toEqual([]);
  });

  test("still reaches a teammate who asked for something private", async () => {
    const { member, told, vote } = await setup({
      authorId: ADMIN._id,
      isInternal: true,
      voteCount: 9,
    });

    await vote(member);

    expect(await told()).toEqual([reached(10)]);
  });

  test("is not missed when a vote against becomes a vote for", async () => {
    const { feedbackId, member, t, told, vote } = await setup({
      downvoteCount: 1,
      upvoteCount: 10,
      voteCount: 9,
    });
    await t.run((ctx) =>
      ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId,
        userId: MEMBER._id,
        voteType: "downvote",
      })
    );

    await vote(member);

    expect(await told()).toEqual([reached(10)]);
  });
});
