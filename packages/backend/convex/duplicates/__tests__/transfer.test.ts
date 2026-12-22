/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "../../feedback/__tests__/workspace.fixtures";
import { seedFeedback } from "../../test.fixtures";
import type { TestContext } from "../../test.helpers";
import { SCHEDULER_SLACK_MS } from "../../test.helpers";

type Person = { externalUserId: Id<"externalUsers"> } | { userId: string };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const seedRequest = (
  t: TestContext,
  organizationId: Id<"organizations">,
  options: {
    against?: Person[];
    follows?: Person[];
    for?: Person[];
    overrides?: Partial<Doc<"feedback">>;
  }
) =>
  t.run(async (ctx) => {
    const upvoteCount = options.for?.length ?? 0;
    const downvoteCount = options.against?.length ?? 0;
    const feedbackId = await seedFeedback(ctx, organizationId, {
      downvoteCount,
      upvoteCount,
      voteCount: upvoteCount - downvoteCount,
      ...options.overrides,
    });
    const ballots = [
      ...(options.for ?? []).map((person) => ({
        person,
        voteType: "upvote" as const,
      })),
      ...(options.against ?? []).map((person) => ({
        person,
        voteType: "downvote" as const,
      })),
    ];
    for (const { person, voteType } of ballots) {
      await ctx.db.insert("feedbackVotes", {
        createdAt: 1,
        feedbackId,
        voteType,
        ...person,
      });
    }
    for (const person of options.follows ?? []) {
      await ctx.db.insert("feedbackSubscriptions", {
        createdAt: 1,
        feedbackId,
        ...person,
      });
    }
    return feedbackId;
  });

const peopleOn = (t: TestContext, feedbackId: Id<"feedback">) =>
  t.run(async (ctx) => {
    const votes = await ctx.db
      .query("feedbackVotes")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
      .collect();
    const follows = await ctx.db
      .query("feedbackSubscriptions")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
      .collect();
    return { follows: follows.length, votes: votes.length };
  });

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const ann = { externalUserId: await seedExternalUser(t, organizationId) };
  const bob = {
    externalUserId: await seedExternalUser(t, organizationId, {
      externalId: "bob",
    }),
  };
  const sofia = { userId: CUSTOMER._id };
  const theo = { userId: MEMBER._id };
  const source = await seedRequest(t, organizationId, {
    against: [theo],
    follows: [ann, bob, sofia],
    for: [ann, bob, sofia],
    overrides: { commentCount: 3, title: "Night theme" },
  });
  const target = await seedRequest(t, organizationId, {
    follows: [ann],
    for: [ann, sofia],
    overrides: { title: "Dark mode" },
  });
  const pairId = await t.run((ctx) =>
    ctx.db.insert("duplicatePairs", {
      detectedAt: 1,
      feedbackIdA: source,
      feedbackIdB: target,
      organizationId,
      similarityScore: 0.9,
      status: "pending",
    })
  );
  return { ...workspace, ann, bob, pairId, source, target, theo };
};

const merge = (
  { admin, source, target }: Awaited<ReturnType<typeof setup>>,
  pairId?: Id<"duplicatePairs">
) =>
  admin.mutation(api.duplicates.merge.mergeFeedback, {
    pairId,
    sourceFeedbackId: source,
    targetFeedbackId: target,
  });

describe("merging", () => {
  test("counts a widget user who voted on both only once, as the preview said", async () => {
    const workspace = await setup();
    const { member, source, t, target } = workspace;
    const preview = await member.query(api.duplicates.compare.previewMerge, {
      sourceFeedbackId: source,
      targetFeedbackId: target,
    });
    expect(preview).toEqual({
      followersMoving: 2,
      movingAgainst: 1,
      movingFor: 1,
      notesStaying: 0,
      overlap: 2,
      repliesStaying: 3,
      resultVotes: 2,
    });

    await merge(workspace, workspace.pairId);

    expect(await requestDoc(t, target)).toMatchObject({
      downvoteCount: 1,
      upvoteCount: 3,
      voteCount: 2,
    });
    expect(await peopleOn(t, target)).toEqual({ follows: 3, votes: 4 });
  });

  test("a widget user whose two votes met can still change their mind", async () => {
    const workspace = await setup();
    const { ann, organizationId, t, target } = workspace;
    await merge(workspace);
    const actor = {
      ...ann,
      feedbackId: target,
      hasPrivateAccess: false,
      organizationId,
    };
    expect(
      await t.mutation(
        internal.feedback.api_public_write.voteFeedbackByOrganization,
        actor
      )
    ).toEqual({ voteCount: 1, voted: false });
    expect(
      await t.mutation(
        internal.feedback.api_public_write.unsubscribeFeedbackByOrganization,
        actor
      )
    ).toEqual({ unsubscribed: true });
  });

  test("settles the pair of two requests that were picked by hand", async () => {
    const workspace = await setup();
    await merge(workspace);
    const pair = await workspace.t.run((ctx) => ctx.db.get(workspace.pairId));
    expect(pair).toMatchObject({ resolvedBy: ADMIN._id, status: "merged" });
  });
});

describe("undoing a merge", () => {
  test("sends everybody back and offers the pair again", async () => {
    const workspace = await setup();
    const { admin, organizationId, pairId, source, t, target } = workspace;
    const before = await requestDoc(t, target);
    const mergeId = await merge(workspace);
    const [entry] = await admin.query(api.duplicates.merge.getMergeHistory, {
      organizationId,
    });
    expect(entry).toMatchObject({
      _id: mergeId,
      canUndo: true,
      sourceTitle: "Night theme",
      targetTitle: "Dark mode",
    });

    await admin.mutation(api.duplicates.merge.undoMerge, { mergeId });

    expect(await requestDoc(t, target)).toMatchObject({
      downvoteCount: before.downvoteCount,
      upvoteCount: before.upvoteCount,
      voteCount: before.voteCount,
    });
    expect(await peopleOn(t, target)).toEqual({ follows: 1, votes: 2 });
    expect(await peopleOn(t, source)).toEqual({ follows: 3, votes: 4 });
    const restored = await requestDoc(t, source);
    expect(restored.isMerged).toBeUndefined();
    expect(restored.mergedIntoId).toBeUndefined();
    expect(await t.run((ctx) => ctx.db.get(pairId))).toMatchObject({
      status: "pending",
    });
    await expect(
      admin.mutation(api.duplicates.merge.undoMerge, { mergeId })
    ).rejects.toThrow("This merge can no longer be undone");
  });

  test("keeps the vote of somebody who voted on the request that stays afterwards", async () => {
    const workspace = await setup();
    const { admin, outsider, t, target } = workspace;
    const mergeId = await merge(workspace);
    await outsider.mutation(api.feedback.votes.toggle, {
      feedbackId: target,
      voteType: "upvote",
    });
    await admin.mutation(api.duplicates.merge.undoMerge, { mergeId });
    expect(await requestDoc(t, target)).toMatchObject({
      downvoteCount: 0,
      upvoteCount: 3,
      voteCount: 3,
    });
  });

  test("ends after a day", async () => {
    const workspace = await setup();
    const mergeId = await merge(workspace);
    vi.advanceTimersByTime(24 * 60 * 60 * 1000 + SCHEDULER_SLACK_MS);
    await expect(
      workspace.admin.mutation(api.duplicates.merge.undoMerge, { mergeId })
    ).rejects.toThrow("This merge can no longer be undone");
  });

  test("is only for the latest merge into a request", async () => {
    const workspace = await setup();
    const { admin, organizationId, t, target } = workspace;
    const first = await merge(workspace);
    const another = await seedRequest(t, organizationId, {});
    const second = await admin.mutation(api.duplicates.merge.mergeFeedback, {
      sourceFeedbackId: another,
      targetFeedbackId: target,
    });
    await expect(
      admin.mutation(api.duplicates.merge.undoMerge, { mergeId: first })
    ).rejects.toThrow("This merge can no longer be undone");
    await admin.mutation(api.duplicates.merge.undoMerge, { mergeId: second });
    await admin.mutation(api.duplicates.merge.undoMerge, { mergeId: first });
    expect((await requestDoc(t, target)).voteCount).toBe(2);
  });

  test("is not possible for merges from before the moved rows were kept", async () => {
    const workspace = await setup();
    const { admin, organizationId, t } = workspace;
    const mergeId = await merge(workspace);
    await t.run((ctx) =>
      ctx.db.patch(mergeId, {
        insertedSubscriptionIds: undefined,
        insertedVoteIds: undefined,
      })
    );
    const [entry] = await admin.query(api.duplicates.merge.getMergeHistory, {
      organizationId,
    });
    expect(entry).toMatchObject({ canUndo: false, undoableUntil: null });
  });

  test("is for admins of the workspace", async () => {
    const workspace = await setup();
    const { member, organizationId, outsider } = workspace;
    const mergeId = await merge(workspace);
    await expect(
      member.mutation(api.duplicates.merge.undoMerge, { mergeId })
    ).rejects.toThrow("Only admins can undo a merge");
    await expect(
      outsider.mutation(api.duplicates.merge.undoMerge, { mergeId })
    ).rejects.toThrow("You don’t have access to this workspace");
    const [entry] = await member.query(api.duplicates.merge.getMergeHistory, {
      organizationId,
    });
    expect(entry?.canUndo).toBe(false);
  });
});
