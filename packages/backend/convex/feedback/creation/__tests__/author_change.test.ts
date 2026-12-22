/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import { scheduledFunctionNames, seedFeedback } from "../../../test.fixtures";
import {
  CUSTOMER,
  MEMBER,
  OUTSIDER,
  requestDoc,
  setupWorkspace,
} from "../../__tests__/workspace.fixtures";

const TRIAGE = "feedback/auto_tagging_actions:processAutoTagging";
const NOT_CHANGED =
  "Other people have voted on this request or answered it, so it can’t be changed anymore. Add a comment instead.";
const NOT_REMOVED =
  "Other people have voted on this request or answered it, so it can’t be removed anymore. Add a comment instead.";
const GONE = "This request doesn’t exist anymore.";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
});

type Setup = Partial<Doc<"feedback">>;

const setup = async (
  request: Setup = {},
  organization: Partial<Doc<"organizations">> = {}
) => {
  const workspace = await setupWorkspace(organization);
  const { customer, organizationId, t } = workspace;
  const id = await t.run(async (ctx) => {
    const feedbackId = await seedFeedback(ctx, organizationId, {
      authorId: CUSTOMER._id,
      downvoteCount: 0,
      upvoteCount: 1,
      voteCount: 1,
      ...request,
    });
    await ctx.db.insert("feedbackVotes", {
      createdAt: Date.now(),
      feedbackId,
      userId: CUSTOMER._id,
      voteType: "upvote",
    });
    return feedbackId;
  });
  const edit = (title = "Buy cheap watches") =>
    customer.mutation(api.feedback.mutations.update, { id, title });
  const remove = () => customer.mutation(api.feedback.actions.remove, { id });
  const canChange = async () =>
    (await customer.query(api.feedback.queries.get, { id }))?.canChange;
  const triageRuns = async () => {
    const names = await t.run((ctx) => scheduledFunctionNames(ctx));
    return names.filter((name) => name === TRIAGE).length;
  };
  const triage = async (junk: number) => {
    const { description, title } = await requestDoc(t, id);
    const runId = await t.mutation(internal.feedback.triage_runs.start, {
      feedbackId: id,
      input: { description, title },
      tags: [],
    });
    await t.mutation(internal.feedback.triage_runs.complete, {
      answers: ["junk", "needsReview", "usefulness"].map((questionId) => ({
        probability: junk,
        questionId,
      })),
      junk,
      needsReview: 0,
      runId,
      tagIds: [],
      usefulness: 0,
    });
  };
  return {
    ...workspace,
    canChange,
    edit,
    id,
    read: () => requestDoc(t, id),
    remove,
    triage,
    triageRuns,
  };
};

describe("an outsider who changes their own public request", () => {
  test("sends it through the spam check again", async () => {
    const { canChange, edit, read, triage, triageRuns } = await setup();
    expect(await canChange()).toBe(true);

    await edit();

    expect(await read()).toMatchObject({
      isApproved: false,
      title: "Buy cheap watches",
    });
    expect(await triageRuns()).toBe(1);

    await triage(0.99);
    expect((await read()).isApproved).toBe(false);
  });

  test("gets it back on the board when it is fine", async () => {
    const { edit, read, triage } = await setup({
      publicationReviewedAt: 1,
      publicationReviewedBy: MEMBER._id,
    });
    await edit("Dark mode for the dashboard");
    await triage(0.01);
    expect((await read()).isApproved).toBe(true);
  });

  test("waits for a person on a board that approves first", async () => {
    const { edit, read, triage } = await setup(
      { publicationReviewedAt: 1, publicationReviewedBy: MEMBER._id },
      { feedbackSettings: { requireApproval: true } }
    );
    await edit("Dark mode for the dashboard");
    await triage(0.01);
    expect((await read()).isApproved).toBe(false);
  });

  test("can’t free a request that a teammate holds back", async () => {
    const { edit, read, triage } = await setup({
      isApproved: false,
      publicationReviewedAt: 1,
      publicationReviewedBy: MEMBER._id,
    });
    await edit("Dark mode for the dashboard");
    await triage(0.01);
    expect((await read()).isApproved).toBe(false);
  });
});

const act = {
  "a teammate answered": (ctx: MutationCtx, id: Id<"feedback">) =>
    ctx.db.patch(id, { firstAnsweredAt: Date.now() }),
  "it is in a milestone": async (
    ctx: MutationCtx,
    id: Id<"feedback">,
    organizationId: Id<"organizations">
  ) => {
    const milestoneId = await ctx.db.insert("milestones", {
      color: "blue",
      createdAt: Date.now(),
      isPublic: true,
      name: "Spring",
      order: 0,
      organizationId,
      status: "active",
      timeHorizon: "now",
      updatedAt: Date.now(),
    });
    await ctx.db.insert("milestoneFeedback", {
      addedAt: Date.now(),
      feedbackId: id,
      milestoneId,
    });
  },
  "it is planned": (ctx: MutationCtx, id: Id<"feedback">) =>
    ctx.db.patch(id, { status: "planned" }),
  "somebody else commented": async (
    ctx: MutationCtx,
    feedbackId: Id<"feedback">
  ) => {
    for (const authorId of [CUSTOMER._id, OUTSIDER._id]) {
      await ctx.db.insert("comments", {
        authorId,
        body: "Same here",
        createdAt: Date.now(),
        feedbackId,
        isOfficial: false,
        updatedAt: Date.now(),
      });
    }
  },
  "somebody else voted": (ctx: MutationCtx, feedbackId: Id<"feedback">) =>
    ctx.db.insert("feedbackVotes", {
      createdAt: Date.now(),
      feedbackId,
      userId: OUTSIDER._id,
      voteType: "upvote",
    }),
};

describe.each(Object.entries(act))("once %s", (_, happen) => {
  test("the outsider who asked can’t change or remove it", async () => {
    const { canChange, edit, id, organizationId, read, remove, t } =
      await setup();
    await t.run(async (ctx) => {
      await happen(ctx, id, organizationId);
    });

    await expect(edit()).rejects.toThrow(NOT_CHANGED);
    await expect(remove()).rejects.toThrow(NOT_REMOVED);
    expect(await canChange()).toBe(false);
    expect(await read()).toMatchObject({ title: "Draft lost on save" });
    expect((await read()).deletedAt).toBeUndefined();
  });
});

test("their own comments don’t stop them", async () => {
  const { customer, id, read, remove } = await setup();
  await customer.mutation(api.feedback.comments.create, {
    body: "It also happens on Safari",
    feedbackId: id,
  });
  await remove();
  expect((await read()).deletedAt).toBeDefined();
});

test.each<Setup>([{ deletedAt: 1 }, { isInternal: true }])(
  "a request they can’t see is gone for them: %o",
  async (request) => {
    const { edit, remove } = await setup(request);
    await expect(edit()).rejects.toThrow(GONE);
    await expect(remove()).rejects.toThrow(GONE);
  }
);

test("a teammate still rewords and removes their own", async () => {
  const { admin, id, member, read, t } = await setup({
    authorId: MEMBER._id,
    firstAnsweredAt: 1,
    status: "planned",
  });
  await member.mutation(api.feedback.mutations.update, {
    id,
    title: "Dark mode",
  });
  expect(await read()).toMatchObject({ isApproved: true, title: "Dark mode" });
  const seen = (viewer: typeof member) =>
    viewer.query(api.feedback.queries.get, { id });
  expect((await seen(member))?.canChange).toBe(true);
  expect((await seen(admin))?.canChange).toBe(true);
  expect((await t.query(api.feedback.queries.get, { id }))?.canChange).toBe(
    false
  );
  await member.mutation(api.feedback.actions.remove, { id });
  expect((await read()).deletedAt).toBeDefined();
});
