/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import { SYSTEM_ACTOR_ID } from "../../../shared/actors";
import { seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  CUSTOMER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "../workspace.fixtures";
import { seedPair } from "./linked_records.fixtures";

const NO_ACCESS = "You don't have access to this organization";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const request = (overrides: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, overrides));
  const vote = (
    feedbackId: Id<"feedback">,
    voter: Pick<Doc<"feedbackVotes">, "externalUserId" | "userId">
  ) =>
    t.run((ctx) =>
      ctx.db.insert("feedbackVotes", {
        createdAt: 1,
        feedbackId,
        voteType: "upvote",
        ...voter,
      })
    );
  return { ...workspace, request, vote };
};

test("counts open requests, the people behind them and who still waits", async () => {
  const { member, organizationId, request, t, vote } = await setup();
  const ann = await seedExternalUser(t, organizationId, { name: "Ann" });
  const asked = await request({ authorId: CUSTOMER._id, voteCount: 2 });
  const planned = await request({
    externalUserId: ann,
    source: "api",
    status: "planned",
    voteCount: 1,
  });
  await vote(asked, { userId: CUSTOMER._id });
  await vote(asked, { externalUserId: ann });
  await vote(planned, { userId: "u9" });
  await request({ authorId: SYSTEM_ACTOR_ID, status: "in_progress" });
  const shipped = await request({ status: "completed", voteCount: 1 });
  await vote(shipped, { userId: "only-voted-on-shipped" });
  await request({ deletedAt: 1 });
  await request({ isMerged: true });

  expect(
    await member.query(api.feedback.requests.summary, { organizationId })
  ).toEqual({
    isPartial: false,
    open: 3,
    pairs: 0,
    people: 3,
    toReview: 0,
    waiting: 1,
  });
});

test("an answered request no longer waits", async () => {
  const { admin, member, organizationId, request } = await setup();
  const feedbackId = await request({ authorId: CUSTOMER._id });
  const waiting = async () =>
    (await member.query(api.feedback.requests.summary, { organizationId }))
      .waiting;

  expect(await waiting()).toBe(1);
  await admin.mutation(api.feedback.mutations.update, {
    id: feedbackId,
    status: "under_review",
  });
  expect(await waiting()).toBe(0);
});

test("counts what waits for review and the open pairs", async () => {
  const { member, organizationId, request, t } = await setup();
  await request({ isApproved: false });
  const first = await requestDoc(t, await request({ authorId: ADMIN._id }));
  const second = await request({ authorId: ADMIN._id });
  const gone = await request({ authorId: ADMIN._id, deletedAt: 1 });
  await t.run(async (ctx) => {
    await seedPair(ctx, first, second);
    await seedPair(ctx, first, gone);
  });

  expect(
    await member.query(api.feedback.requests.summary, { organizationId })
  ).toMatchObject({ open: 3, pairs: 1, toReview: 1 });
});

test("only members get it", async () => {
  const { customer, organizationId, outsider, t } = await setup();
  for (const viewer of [customer, outsider]) {
    await expect(
      viewer.query(api.feedback.requests.summary, { organizationId })
    ).rejects.toThrow(NO_ACCESS);
  }
  await expect(
    t.query(api.feedback.requests.summary, { organizationId })
  ).rejects.toThrow();
});
