/// <reference types="vite/client" />
import { describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import { scheduledFunctionNames, seedFeedback } from "../../../test.fixtures";
import type { TestContext } from "../../../test.helpers";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  OUTSIDER,
  setupWorkspace,
} from "../../__tests__/workspace.fixtures";

const setup = async () => {
  const workspace = await setupWorkspace();
  const feedbackId = await workspace.t.run((ctx) =>
    seedFeedback(ctx, workspace.organizationId, {
      authorId: CUSTOMER._id,
      downvoteCount: 0,
      title: "Dark mode",
      upvoteCount: 0,
    })
  );
  return { ...workspace, feedbackId };
};

const notificationsOf = (t: TestContext, userId: string) =>
  t.run(async (ctx) => {
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    return rows.map((row) => row.title);
  });

const drain = async (t: TestContext) => {
  await t.finishAllScheduledFunctions(vi.runAllTimers);
};

describe("who is told", () => {
  test("a team reply reaches the author, the owner and the followers once", async () => {
    vi.useFakeTimers();
    const { admin, customer, feedbackId, member, outsider, t } = await setup();
    await t.run((ctx) => ctx.db.patch(feedbackId, { assigneeId: MEMBER._id }));
    for (const follower of [customer, outsider, member, admin]) {
      await follower.mutation(api.feedback.subscriptions.toggle, {
        feedbackId,
      });
    }
    await admin.mutation(api.feedback.comments.create, {
      body: "Planned for January",
      feedbackId,
    });
    await drain(t);

    expect(await notificationsOf(t, CUSTOMER._id)).toEqual([
      "New comment on your request",
    ]);
    expect(await notificationsOf(t, MEMBER._id)).toEqual([
      "New comment on a request you own",
    ]);
    expect(await notificationsOf(t, OUTSIDER._id)).toEqual([
      "New comment on a request you follow",
    ]);
    expect(await notificationsOf(t, ADMIN._id)).toEqual([]);
    vi.useRealTimers();
  });

  test("a note is only announced inside the team", async () => {
    vi.useFakeTimers();
    const { admin, customer, feedbackId, member, outsider, t } = await setup();
    for (const follower of [customer, outsider, member]) {
      await follower.mutation(api.feedback.subscriptions.toggle, {
        feedbackId,
      });
    }
    await admin.mutation(api.feedback.comments.create, {
      body: "Sales wants it",
      feedbackId,
      isInternal: true,
    });
    await drain(t);

    expect(await notificationsOf(t, MEMBER._id)).toEqual(["New team note"]);
    expect(await notificationsOf(t, CUSTOMER._id)).toEqual([]);
    expect(await notificationsOf(t, OUTSIDER._id)).toEqual([]);
    vi.useRealTimers();
  });

  test("followers of a request that is private now are not told", async () => {
    vi.useFakeTimers();
    const { admin, feedbackId, outsider, t } = await setup();
    await outsider.mutation(api.feedback.subscriptions.toggle, { feedbackId });
    await t.run((ctx) => ctx.db.patch(feedbackId, { isInternal: true }));
    await admin.mutation(api.feedback.comments.create, {
      body: "Kept to ourselves",
      feedbackId,
    });
    await drain(t);
    expect(await notificationsOf(t, OUTSIDER._id)).toEqual([]);
    vi.useRealTimers();
  });

  test.each([
    ["waits for approval", { isApproved: false }],
    ["is for the team only", { isInternal: true }],
  ])(
    "an author outside the team hears nothing while their request %s",
    async (_what, held) => {
      const { admin, feedbackId, t } = await setup();
      await t.run((ctx) => ctx.db.patch(feedbackId, held));
      const reply = (body: string) =>
        admin.mutation(api.feedback.comments.create, { body, feedbackId });

      await reply("They cannot open this");
      expect(await notificationsOf(t, CUSTOMER._id)).toEqual([]);

      await t.run((ctx) =>
        ctx.db.patch(feedbackId, { isApproved: true, isInternal: undefined })
      );
      await reply("Now they can");
      expect(await notificationsOf(t, CUSTOMER._id)).toEqual([
        "New comment on your request",
      ]);
    }
  );

  test("an author hears nothing from a portal that is not public", async () => {
    const { admin, feedbackId, organizationId, t } = await setup();
    await t.run((ctx) => ctx.db.patch(organizationId, { isPublic: false }));

    await admin.mutation(api.feedback.comments.create, {
      body: "Kept to ourselves",
      feedbackId,
    });

    expect(await notificationsOf(t, CUSTOMER._id)).toEqual([]);
  });

  test("a direct reply reaches the person it answers", async () => {
    const { customer, feedbackId, outsider, t } = await setup();
    const parentId = await outsider.mutation(api.feedback.comments.create, {
      body: "Same here",
      feedbackId,
    });
    await customer.mutation(api.feedback.comments.create, {
      body: "Glad I am not alone",
      feedbackId,
      parentId,
    });
    expect(await notificationsOf(t, OUTSIDER._id)).toEqual([
      "New reply to your comment",
    ]);
    expect(await t.run(scheduledFunctionNames)).not.toContain(
      "feedback/thread/notify_comment:notifyFollowers"
    );
  });
});
