/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { TestContext } from "../../test.helpers";
import { setupTest } from "../../test.helpers";

const VOTER = { _id: "user_voter", email: "voter@else.test", name: "Vera" };

const seed = async (
  t: TestContext,
  status: Doc<"feedback">["status"] = "planned"
): Promise<{
  feedbackId: Id<"feedback">;
  organizationId: Id<"organizations">;
}> =>
  await t.run(async (ctx) => {
    const now = Date.now();
    const organizationId = await ctx.db.insert("organizations", {
      createdAt: now,
      isPublic: true,
      name: "Acme",
      slug: "acme",
      subscriptionStatus: "none",
      subscriptionTier: "free",
    });
    const feedbackId = await ctx.db.insert("feedback", {
      commentCount: 0,
      createdAt: now,
      description: "",
      isApproved: true,
      isPinned: false,
      organizationId,
      status,
      title: "Dark mode",
      updatedAt: now,
      voteCount: 4,
    });
    return { feedbackId, organizationId };
  });

test("voting moves the vote count every board and detail page reads", async () => {
  const t = setupTest({ authUsers: [VOTER] });
  const { feedbackId } = await seed(t);
  const voter = t.withIdentity({ sessionId: VOTER._id, subject: VOTER._id });
  const shownCount = async () =>
    (await t.query(api.feedback.queries.get, { id: feedbackId }))?.voteCount;

  expect(
    await voter.mutation(api.feedback.votes.toggle, {
      feedbackId,
      voteType: "upvote",
    })
  ).toEqual({ voteCount: 5, voted: true });
  expect(await shownCount()).toBe(5);

  await voter.mutation(api.feedback.votes.toggle, {
    feedbackId,
    voteType: "downvote",
  });
  expect(await shownCount()).toBe(3);

  expect(
    await voter.mutation(api.feedback.votes.toggle, {
      feedbackId,
      voteType: "downvote",
    })
  ).toEqual({ voteCount: 4, voted: false });
  expect(await shownCount()).toBe(4);
});

test("comments written from the widget show their author, without the email", async () => {
  const t = setupTest();
  const { feedbackId, organizationId } = await seed(t);
  await t.run(async (ctx) => {
    const now = Date.now();
    const externalUserId = await ctx.db.insert("externalUsers", {
      avatar: "https://cdn.acme.test/ann.png",
      createdAt: now,
      email: "ann@customer.test",
      externalId: "ann",
      lastSeenAt: now,
      name: "Ann",
      organizationId,
    });
    await ctx.db.insert("comments", {
      body: "Please!",
      createdAt: now,
      externalUserId,
      feedbackId,
      isOfficial: false,
      updatedAt: now,
    });
  });

  const [comment] = await t.query(api.feedback.comments.list, { feedbackId });

  expect(comment?.author).toEqual({
    email: undefined,
    image: "https://cdn.acme.test/ann.png",
    name: "Ann",
  });
  expect(comment).not.toHaveProperty("externalUserId");
  expect(comment).not.toHaveProperty("authorId");
});

test("the shipped page only exists for completed feedback", async () => {
  const t = setupTest();
  const open = await seed(t, "in_progress");
  expect(
    await t.query(api.feedback.queries.getShippedMeta, { id: open.feedbackId })
  ).toBeNull();

  const done = await t.run(
    async (ctx) =>
      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "",
        isApproved: true,
        isPinned: false,
        organizationId: open.organizationId,
        status: "completed",
        title: "Exports",
        updatedAt: Date.now(),
        voteCount: 2,
      })
  );
  expect(
    await t.query(api.feedback.queries.getShippedMeta, { id: done })
  ).toMatchObject({ orgSlug: "acme", title: "Exports" });
});

test("a malformed feedback id in a public URL resolves to not-found", async () => {
  const t = setupTest();
  const { feedbackId } = await seed(t, "completed");

  expect(
    await t.query(api.feedback.queries.resolveId, { id: "not-a-real-id" })
  ).toBeNull();
  expect(
    await t.query(api.feedback.queries.resolveId, { id: feedbackId })
  ).toBe(feedbackId);
  expect(
    await t.query(api.feedback.queries.getShippedMeta, { id: "not-a-real-id" })
  ).toBeNull();
});
