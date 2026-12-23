/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { TestContext } from "../../test.helpers";
import { setupTest } from "../../test.helpers";

const AUTHOR = { _id: "user_author", email: "author@acme.test", name: "Ann" };
const COMMENTER = { _id: "user_commenter", email: "c@else.test", name: "Cy" };

const seedAuthoredFeedback = async (
  t: TestContext,
  options: { authorIsMember: boolean }
): Promise<Id<"feedback">> =>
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
    if (options.authorIsMember) {
      await ctx.db.insert("organizationMembers", {
        createdAt: now,
        organizationId,
        role: "admin",
        userId: AUTHOR._id,
      });
    }
    return await ctx.db.insert("feedback", {
      authorId: AUTHOR._id,
      commentCount: 0,
      createdAt: now,
      description: "",
      isApproved: true,
      isPinned: false,
      organizationId,
      status: "open",
      title: "Dark mode",
      updatedAt: now,
      voteCount: 0,
    });
  });

const pushUrlAfterComment = async (options: { authorIsMember: boolean }) => {
  const t = setupTest({ authUsers: [AUTHOR, COMMENTER] });
  const feedbackId = await seedAuthoredFeedback(t, options);
  await t
    .withIdentity({ sessionId: COMMENTER._id, subject: COMMENTER._id })
    .mutation(api.feedback.comments.create, { body: "+1", feedbackId });

  const scheduled = await t.run(
    async (ctx) => await ctx.db.system.query("_scheduled_functions").collect()
  );
  const push = scheduled.find(
    (job) => job.name === "notifications/push:sendPushNotification"
  );
  return { feedbackId, url: push?.args[0]?.url };
};

test("an end user’s comment notification opens the public feedback page", async () => {
  const { feedbackId, url } = await pushUrlAfterComment({
    authorIsMember: false,
  });
  expect(url).toBe(`/acme/feedback/${feedbackId}`);
});

test("a team member’s comment notification opens the feedback in the dashboard", async () => {
  const { feedbackId, url } = await pushUrlAfterComment({
    authorIsMember: true,
  });
  expect(url).toBe(`/dashboard/acme/feedback/${feedbackId}`);
});
