/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import { requestDoc, setupWorkspace } from "../../__tests__/workspace.fixtures";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** A request with three replies and one team note. */
const setup = async () => {
  const workspace = await setupWorkspace();
  const { customer, member, organizationId, t } = workspace;
  const { feedbackId, milestoneId, otherId } = await t.run(async (ctx) => {
    const requestId = await seedFeedback(ctx, organizationId);
    const milestone = await ctx.db.insert("milestones", {
      color: "blue",
      createdAt: Date.now(),
      isPublic: true,
      name: "Autumn",
      order: 0,
      organizationId,
      status: "active",
      timeHorizon: "now",
      updatedAt: Date.now(),
    });
    await ctx.db.insert("milestoneFeedback", {
      addedAt: Date.now(),
      feedbackId: requestId,
      milestoneId: milestone,
    });
    return {
      feedbackId: requestId,
      milestoneId: milestone,
      otherId: await seedFeedback(ctx, organizationId, { title: "Export" }),
    };
  });
  type Viewer = Pick<typeof customer, "mutation" | "query">;
  const say = (
    who: Viewer,
    comment: { isInternal?: boolean; parentId?: Id<"comments"> } = {}
  ) =>
    who.mutation(api.feedback.comments.create, {
      body: "Same here",
      feedbackId,
      ...comment,
    });
  await say(customer);
  await say(customer);
  await say(member);
  const noteId = await say(member, { isInternal: true });

  const countsSeenBy = async (who: Viewer) => {
    const [page, list, milestone, milestones] = await Promise.all([
      who.query(api.feedback.queries.get, { id: feedbackId }),
      who.query(api.feedback.list.listByOrganization, { organizationId }),
      who.query(api.organizations.milestones.get, { id: milestoneId }),
      who.query(api.organizations.milestones.list, { organizationId }),
    ]);
    return {
      list: list.find(({ _id }) => _id === feedbackId),
      milestone: milestone?.feedback[0],
      milestones: milestones[0]?.feedbackPreview[0],
      page,
    };
  };
  return {
    ...workspace,
    countsSeenBy,
    feedbackId,
    noteId,
    otherId,
    say,
  };
};

describe("how much was said about a request", () => {
  test("the list, the page and milestones agree on replies and on team notes", async () => {
    const { countsSeenBy, member } = await setup();

    const counts = { commentCount: 3, noteCount: 1 };
    expect(await countsSeenBy(member)).toMatchObject({
      list: counts,
      milestone: counts,
      milestones: counts,
      page: counts,
    });
  });

  test("comparing and merging show both numbers too", async () => {
    const { feedbackId, member, otherId } = await setup();

    expect(
      await member.query(api.duplicates.compare.get, {
        firstId: feedbackId,
        secondId: otherId,
      })
    ).toMatchObject({
      first: { commentCount: 3, noteCount: 1 },
      second: { commentCount: 0, noteCount: 0 },
    });
    expect(
      await member.query(api.duplicates.compare.previewMerge, {
        sourceFeedbackId: feedbackId,
        targetFeedbackId: otherId,
      })
    ).toMatchObject({ notesStaying: 1, repliesStaying: 3 });
  });

  test("nobody outside the team learns that there are notes", async () => {
    const { countsSeenBy, customer } = await setup();

    const counts = { commentCount: 3, noteCount: null };
    expect(await countsSeenBy(customer)).toMatchObject({
      list: counts,
      milestone: counts,
      milestones: counts,
      page: counts,
    });
  });

  test("a deleted note is no longer counted, with everything under it", async () => {
    const { admin, countsSeenBy, member, noteId, say } = await setup();
    await say(member, { parentId: noteId });
    expect(await countsSeenBy(member)).toMatchObject({
      page: { commentCount: 3, noteCount: 2 },
    });

    await admin.mutation(api.feedback.comments.remove, { id: noteId });

    expect(await countsSeenBy(member)).toMatchObject({
      page: { commentCount: 3, noteCount: 0 },
    });
  });

  test("requests from before the count get theirs from the notes they have", async () => {
    const { feedbackId, t } = await setup();
    await t.run((ctx) => ctx.db.patch(feedbackId, { noteCount: undefined }));

    for (const _run of [1, 2]) {
      await t.mutation(internal.feedback.backfill.request_counters.run, {});
      await t.finishAllScheduledFunctions(vi.runAllTimers);
    }

    expect(await requestDoc(t, feedbackId)).toMatchObject({
      commentCount: 3,
      noteCount: 1,
    });
  });
});
