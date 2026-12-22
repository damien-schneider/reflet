/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../../_generated/api";
import { seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  MEMBER,
  requestDoc,
  setupWorkspace,
} from "../workspace.fixtures";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const feedbackId = await t.run((ctx) => seedFeedback(ctx, organizationId));
  return { ...workspace, feedbackId };
};

test("any member writes it down, and the last one is remembered", async () => {
  const { admin, feedbackId, member, t } = await setup();
  await member.mutation(api.feedback.decision.save, {
    decision: "  Not before January  ",
    feedbackId,
  });
  expect(await requestDoc(t, feedbackId)).toMatchObject({
    decision: "Not before January",
    decisionUpdatedBy: MEMBER._id,
  });

  await admin.mutation(api.feedback.decision.save, {
    decision: "January",
    feedbackId,
  });
  await admin.mutation(api.feedback.decision.save, {
    decision: "January",
    feedbackId,
  });
  expect((await requestDoc(t, feedbackId)).decisionUpdatedBy).toBe(ADMIN._id);
  const logs = await t.run((ctx) => ctx.db.query("activityLogs").collect());
  expect(logs.map((log) => [log.action, log.authorId])).toEqual([
    ["decision_changed", MEMBER._id],
    ["decision_changed", ADMIN._id],
  ]);
});

test("an empty text clears it", async () => {
  const { feedbackId, member, t } = await setup();
  await member.mutation(api.feedback.decision.save, {
    decision: "January",
    feedbackId,
  });
  await member.mutation(api.feedback.decision.save, {
    decision: "  ",
    feedbackId,
  });
  const feedback = await requestDoc(t, feedbackId);
  expect(feedback.decision).toBeUndefined();
  expect(feedback.decisionUpdatedBy).toBeUndefined();
});

test("stops at 2,000 characters", async () => {
  const { feedbackId, member } = await setup();
  await member.mutation(api.feedback.decision.save, {
    decision: "a".repeat(2000),
    feedbackId,
  });
  await expect(
    member.mutation(api.feedback.decision.save, {
      decision: "a".repeat(2001),
      feedbackId,
    })
  ).rejects.toThrow("Keep the decision under 2,000 characters");
});

test("nobody outside the team can write it", async () => {
  const { customer, feedbackId, outsider } = await setup();
  for (const viewer of [customer, outsider]) {
    await expect(
      viewer.mutation(api.feedback.decision.save, { decision: "x", feedbackId })
    ).rejects.toThrow("You don't have access to this organization");
  }
});
