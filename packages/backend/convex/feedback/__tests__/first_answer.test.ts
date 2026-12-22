/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import { API_ACTOR_ID, agentActorId } from "../../shared/actors";
import { seedFeedback } from "../../test.fixtures";
import type { TestContext } from "../../test.helpers";
import {
  isWaitingForAnswer,
  recordStageAnswer,
  teamIdsOf,
} from "../first_answer";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "./workspace.fixtures";

const COUNTED = { downvoteCount: 0, upvoteCount: 0 };

const isWaiting = (t: TestContext, feedbackId: Id<"feedback">) =>
  t.run(async (ctx) => {
    const feedback = await ctx.db.get(feedbackId);
    if (!feedback) {
      throw new Error("Request not found");
    }
    const teamIds = await teamIdsOf(ctx, feedback.organizationId);
    return await isWaitingForAnswer(ctx, feedback, teamIds);
  });

const setup = async (overrides: Partial<Doc<"feedback">> = {}) => {
  const workspace = await setupWorkspace();
  const feedbackId = await workspace.t.run((ctx) =>
    seedFeedback(ctx, workspace.organizationId, {
      authorId: CUSTOMER._id,
      ...COUNTED,
      ...overrides,
    })
  );
  return { ...workspace, feedbackId };
};

describe("what answers a request", () => {
  test("a customer’s comment does not, a member’s public reply does", async () => {
    const { customer, feedbackId, member, t } = await setup();
    await customer.mutation(api.feedback.comments.create, {
      body: "Any news?",
      feedbackId,
    });
    expect(await isWaiting(t, feedbackId)).toBe(true);

    const id = await member.mutation(api.feedback.comments.create, {
      body: "Looking at it",
      feedbackId,
    });
    const reply = await t.run((ctx) => ctx.db.get(id));
    expect((await requestDoc(t, feedbackId)).firstAnsweredAt).toBe(
      reply?.createdAt
    );
    expect(await isWaiting(t, feedbackId)).toBe(false);
  });

  test("deleting the only answer makes the request wait again", async () => {
    const { feedbackId, member, t } = await setup();
    const id = await member.mutation(api.feedback.comments.create, {
      body: "Oops, wrong request",
      feedbackId,
    });
    await member.mutation(api.feedback.comments.remove, { id });
    expect(await isWaiting(t, feedbackId)).toBe(true);
  });

  test("an official comment by a key does, as does marking one official", async () => {
    const { feedbackId, organizationId, t } = await setup();
    await t.mutation(internal.admin_api.comments.createComment, {
      body: "Shipped",
      feedbackId,
      organizationId,
    });
    expect(await isWaiting(t, feedbackId)).toBe(false);

    const externalUserId = await seedExternalUser(t, organizationId);
    const other = await t.run((ctx) =>
      seedFeedback(ctx, organizationId, COUNTED)
    );
    const { id: commentId } = await t.mutation(
      internal.feedback.api_public_write.addCommentByOrganization,
      {
        body: "From our support desk",
        externalUserId,
        feedbackId: other,
        hasPrivateAccess: false,
        organizationId,
      }
    );
    expect(await isWaiting(t, other)).toBe(true);
    await t.mutation(internal.admin_api.feedback.markCommentOfficial, {
      commentId,
      isOfficial: true,
      organizationId,
    });
    expect(await isWaiting(t, other)).toBe(false);
  });

  test("a stage move by a person does, one by an agent or the API does not", async () => {
    const { feedbackId, t } = await setup();
    const move = (actorId: string) =>
      t.run(async (ctx) => {
        const feedback = await ctx.db.get(feedbackId);
        if (feedback) {
          await recordStageAnswer(ctx, feedback, { actorId });
        }
      });
    await move(API_ACTOR_ID);
    await move(agentActorId("claude"));
    expect(await isWaiting(t, feedbackId)).toBe(true);
    await move(ADMIN._id);
    expect(await isWaiting(t, feedbackId)).toBe(false);
  });
});

test.each<{ overrides: Partial<Doc<"feedback">>; waits: boolean }>([
  { overrides: {}, waits: true },
  { overrides: { status: "under_review" }, waits: true },
  { overrides: { status: "planned" }, waits: false },
  { overrides: { isApproved: false }, waits: true },
  { overrides: { isInternal: true }, waits: false },
  { overrides: { isMerged: true }, waits: false },
  { overrides: { deletedAt: 1 }, waits: false },
  { overrides: { authorId: MEMBER._id }, waits: false },
  { overrides: { authorId: "system" }, waits: false },
  { overrides: { authorId: undefined }, waits: true },
  { overrides: { authorId: "anonymous:unknown" }, waits: true },
])("$overrides waits for a first answer: $waits", async (example) => {
  const { feedbackId, t } = await setup(example.overrides);
  expect(await isWaiting(t, feedbackId)).toBe(example.waits);
});

describe("requests from before this was stored", () => {
  const LEGACY = { downvoteCount: undefined, upvoteCount: undefined };

  test("are read from their conversation", async () => {
    const { feedbackId, t } = await setup({ ...LEGACY, commentCount: 1 });
    await t.run((ctx) =>
      ctx.db.insert("comments", {
        authorId: MEMBER._id,
        body: "On it",
        createdAt: 5,
        feedbackId,
        isOfficial: false,
        updatedAt: 5,
      })
    );
    expect(await isWaiting(t, feedbackId)).toBe(false);
  });

  test("are read from their stage history, and settled by the next vote", async () => {
    const { customer, feedbackId, organizationId, t } = await setup({
      ...LEGACY,
      createdAt: 1,
      status: "under_review",
    });
    expect(await isWaiting(t, feedbackId)).toBe(true);
    await t.run((ctx) =>
      ctx.db.insert("activityLogs", {
        action: "status_changed",
        authorId: ADMIN._id,
        createdAt: 7,
        feedbackId,
        organizationId,
      })
    );
    expect(await isWaiting(t, feedbackId)).toBe(false);

    await customer.mutation(api.feedback.votes.toggle, {
      feedbackId,
      voteType: "upvote",
    });
    expect(await requestDoc(t, feedbackId)).toMatchObject({
      downvoteCount: 0,
      firstAnsweredAt: 7,
      upvoteCount: 1,
    });
  });
});
