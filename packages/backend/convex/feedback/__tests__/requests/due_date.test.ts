/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import { HOUR_MS } from "../../../shared/utc_time";
import { seedFeedback } from "../../../test.fixtures";
import { requestDoc, setupWorkspace } from "../workspace.fixtures";

const JANUARY_8 = Date.UTC(2027, 0, 8);
const MIDNIGHT_IN_TOKYO = JANUARY_8 - 9 * HOUR_MS;
const MIDNIGHT_IN_NEW_YORK = JANUARY_8 + 5 * HOUR_MS;

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const feedbackId = await t.run((ctx) => seedFeedback(ctx, organizationId));
  const deadline = async () => (await requestDoc(t, feedbackId)).deadline;
  return { ...workspace, deadline, feedbackId };
};

test("a due date is kept as a day, whatever clock it was picked on", async () => {
  const { admin, deadline, feedbackId } = await setup();
  for (const picked of [JANUARY_8, MIDNIGHT_IN_TOKYO, MIDNIGHT_IN_NEW_YORK]) {
    await admin.mutation(api.feedback.triage_actions.updateAnalysis, {
      deadline: picked,
      feedbackId,
    });
    expect(await deadline()).toBe(JANUARY_8);
  }

  await admin.mutation(api.feedback.triage_actions.updateAnalysis, {
    clearDeadline: true,
    feedbackId,
  });
  expect(await deadline()).toBeUndefined();
});

test("the API keeps a due date as the same day", async () => {
  const { deadline, feedbackId, organizationId, t } = await setup();
  await t.mutation(internal.admin_api.feedback.updateFeedbackAnalysis, {
    deadline: MIDNIGHT_IN_NEW_YORK,
    feedbackId,
    organizationId,
  });
  expect(await deadline()).toBe(JANUARY_8);
});
