/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { evaluateFeedbackTriage } from "../../../feedback/triage_evaluation";
import {
  ADMIN,
  OWNER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../__tests__/team.fixtures";

const CLEAN = {
  answers: [
    { probability: 0.01, questionId: "junk" },
    { probability: 0, questionId: "needsReview" },
    { probability: 0.9, questionId: "usefulness" },
  ],
  junk: 0.01,
  needsReview: 0,
  tagIds: [],
  usefulness: 0.9,
  withhold: false,
};

vi.mock("../../../feedback/triage_evaluation", () => ({
  evaluateFeedbackTriage: vi.fn(),
  isTriageConfigured: () => true,
}));

stubSupportResendKeyForFile();

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** A request from a private conversation, after its scheduled triage ran. */
const requestFromConversation = async () => {
  const team = await setupSupportTeam();
  const conversationId = await team.openCustomerConversation();
  const feedbackId = await team
    .as(ADMIN)
    .mutation(api.support.requests.mutations.createFromConversation, {
      conversationId,
      description: "Their invoice shows the wrong company",
      title: "Edit the company on an invoice",
    });
  await team.t.finishAllScheduledFunctions(vi.runAllTimers);
  return { ...team, feedbackId };
};

type Team = Awaited<ReturnType<typeof requestFromConversation>>;

const stored = (team: Team, id: Id<"feedback">) =>
  team.t.run((ctx) => ctx.db.get(id));

const lastRun = (team: Team) =>
  team.t.run((ctx) => ctx.db.query("feedbackTriageRuns").order("desc").first());

const OUTCOMES = [
  {
    answer: () => Promise.resolve(CLEAN),
    status: "completed",
  },
  {
    answer: () => Promise.reject(new Error("The model is down")),
    status: "failed",
  },
] as const;

describe("a request from a conversation, in a workspace that approves nothing first", () => {
  test.each(OUTCOMES)(
    "stays in review after triage $status",
    async ({ answer, status }) => {
      vi.mocked(evaluateFeedbackTriage).mockImplementation(answer);
      const team = await requestFromConversation();

      expect(await lastRun(team)).toMatchObject({ status });
      expect(await stored(team, team.feedbackId)).toMatchObject({
        isApproved: false,
        reviewRequestedBy: ADMIN._id,
      });
      expect(
        await team.t.query(api.feedback.queries.get, { id: team.feedbackId })
      ).toBeNull();
      const { items } = await team
        .as(ADMIN)
        .query(api.feedback.review.listPendingReview, {
          organizationId: team.organizationId,
        });
      expect(items.map((item) => item._id)).toEqual([team.feedbackId]);
    }
  );

  test("stays in review when an admin runs triage again", async () => {
    vi.mocked(evaluateFeedbackTriage).mockResolvedValue(CLEAN);
    const team = await requestFromConversation();
    await team
      .as(ADMIN)
      .mutation(api.feedback.auto_tagging_jobs.recomputeFeedbackTriage, {
        feedbackId: team.feedbackId,
      });
    await team.t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await stored(team, team.feedbackId))?.isApproved).toBe(false);
  });

  test("tells the other admins that it waits", async () => {
    vi.mocked(evaluateFeedbackTriage).mockResolvedValue(CLEAN);
    const team = await requestFromConversation();
    const alerts = await team.t.run(async (ctx) =>
      (await ctx.db.query("notifications").collect()).filter(
        ({ type }) => type === "new_feedback"
      )
    );
    expect(alerts).toMatchObject([
      { title: "New request to approve", userId: OWNER._id },
    ]);
  });

  test.each([
    [
      "the review",
      (team: Team) =>
        team.as(ADMIN).mutation(api.feedback.publication.setState, {
          feedbackId: team.feedbackId,
          state: "approved",
        }),
    ],
    [
      "an edit",
      (team: Team) =>
        team.as(ADMIN).mutation(api.feedback.mutations.update, {
          id: team.feedbackId,
          isApproved: true,
        }),
    ],
  ])("goes public once a person approves it in %s", async (_way, approve) => {
    vi.mocked(evaluateFeedbackTriage).mockResolvedValue(CLEAN);
    const team = await requestFromConversation();
    await approve(team);
    const feedback = await stored(team, team.feedbackId);
    expect(feedback).toMatchObject({
      isApproved: true,
      publicationReviewedBy: ADMIN._id,
    });
    expect(feedback?.reviewRequestedBy).toBeUndefined();
  });
});
