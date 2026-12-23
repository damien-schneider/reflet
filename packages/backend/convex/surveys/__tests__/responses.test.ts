/// <reference types="vite/client" />
import { afterEach, describe, expect, it, vi } from "vitest";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import {
  DETRACTOR_ENDING,
  seedBranchingSurvey,
} from "./branching_seed.fixture";
import { insertQuestion, insertSurvey } from "./survey_seed.fixture";

const MINUTE_MS = 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
});

async function setupBranching(overrides = {}) {
  const t = setupTest();
  const seeded = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const survey = await seedBranchingSurvey(ctx, organizationId, overrides);
    return { organizationId, ...survey };
  });
  const { organizationId, surveyId } = seeded;
  const start = (respondentId?: string) =>
    t.mutation(internal.surveys.responses.startResponse, {
      organizationId,
      respondentId,
      surveyId,
    });
  const answer = (
    responseId: Id<"surveyResponses">,
    questionId: Id<"surveyQuestions">,
    value: string | number | boolean | string[] | null
  ) =>
    t.mutation(internal.surveys.responses.submitAnswer, {
      organizationId,
      questionId,
      responseId,
      value,
    });
  const complete = (responseId: Id<"surveyResponses">) =>
    t.mutation(internal.surveys.responses.completeResponse, {
      organizationId,
      responseId,
    });
  const answersOf = (responseId: Id<"surveyResponses">) =>
    t.run((ctx) =>
      ctx.db
        .query("surveyAnswers")
        .withIndex("by_response", (q) => q.eq("responseId", responseId))
        .collect()
    );
  return { ...seeded, answer, answersOf, complete, start, t };
}

async function setupLeaving() {
  const seeded = await setupBranching();
  const { organizationId, surveyId, t } = seeded;
  const seedResponse = (seed: {
    answers?: [questionId: Id<"surveyQuestions">, minutesAgo: number][];
    startedMinutesAgo: number;
  }) =>
    t.run(async (ctx) => {
      const now = Date.now();
      const responseId = await ctx.db.insert("surveyResponses", {
        organizationId,
        startedAt: now - seed.startedMinutesAgo * MINUTE_MS,
        status: "in_progress",
        surveyId,
      });
      for (const [questionId, minutesAgo] of seed.answers ?? []) {
        await ctx.db.insert("surveyAnswers", {
          answeredAt: now - minutesAgo * MINUTE_MS,
          organizationId,
          questionId,
          responseId,
          surveyId,
          value: 3,
        });
      }
      return responseId;
    });
  const statusOf = (responseId: Id<"surveyResponses">) =>
    t.run(async (ctx) => (await ctx.db.get(responseId))?.status);
  const sweep = async () => {
    vi.useFakeTimers();
    await t.mutation(internal.surveys.responses.abandonStaleResponses, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    vi.useRealTimers();
  };
  return { ...seeded, seedResponse, statusOf, sweep };
}

describe("survey response counters", () => {
  it("continues a pre-existing survey’s counts without recounting responses", async () => {
    const t = setupTest();
    const { organizationId, surveyId } = await t.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx);
      const surveyId = await insertSurvey(ctx, organizationId, {
        completionRate: 50,
        responseCount: 10,
      });
      await insertQuestion(
        ctx,
        { organizationId, surveyId },
        { order: 0, title: "Anything else?", type: "text" }
      );
      return { organizationId, surveyId };
    });
    const responseId = await t.mutation(
      internal.surveys.responses.startResponse,
      { organizationId, surveyId }
    );
    expect(await t.run((ctx) => ctx.db.get(surveyId))).toMatchObject({
      responseCount: 11,
    });

    const args = { organizationId, responseId };
    await t.mutation(internal.surveys.responses.completeResponse, args);
    await t.mutation(internal.surveys.responses.completeResponse, args);
    expect(await t.run((ctx) => ctx.db.get(surveyId))).toMatchObject({
      completedCount: 6,
      completionRate: 55,
      responseCount: 11,
    });
  });

  it("closes the survey once completed responses reach the cap", async () => {
    const { answer, complete, fix, score, start, surveyId, t } =
      await setupBranching({ maxResponses: 2 });
    const finish = async (responseId: Id<"surveyResponses">) => {
      await answer(responseId, score, 2);
      await answer(responseId, fix, "Speed");
      return await complete(responseId);
    };

    const first = await start("a");
    const second = await start("b");
    const third = await start("c");
    await finish(first);
    expect(await t.run((ctx) => ctx.db.get(surveyId))).toMatchObject({
      status: "active",
    });
    await finish(second);

    expect(await t.run((ctx) => ctx.db.get(surveyId))).toMatchObject({
      completedCount: 2,
      status: "closed",
    });
    await expect(start("d")).rejects.toThrow("not accepting responses");
    await expect(finish(third)).resolves.toEqual({
      endingId: DETRACTOR_ENDING.id,
    });
  });
});

describe("answering", () => {
  it("rejects values the question can’t take with a readable message", async () => {
    const { answer, score, start } = await setupBranching();
    const responseId = await start();

    await expect(answer(responseId, score, 11)).rejects.toThrow(
      "Pick a score from 0 to 10."
    );
    await expect(answer(responseId, score, "nine")).rejects.toThrow(
      "Pick a score from 0 to 10."
    );
  });

  it("rejects statements and questions from another survey", async () => {
    const { answer, organizationId, start, surveyId, t } =
      await setupBranching();
    const { otherQuestion, statement } = await t.run(async (ctx) => {
      const otherSurveyId = await insertSurvey(ctx, organizationId);
      return {
        otherQuestion: await insertQuestion(
          ctx,
          { organizationId, surveyId: otherSurveyId },
          { order: 0, title: "Elsewhere", type: "text" }
        ),
        statement: await insertQuestion(
          ctx,
          { organizationId, surveyId },
          { order: 3, title: "Thanks for reading", type: "statement" }
        ),
      };
    });
    const responseId = await start();

    await expect(answer(responseId, statement, "ok")).rejects.toThrow(
      "doesn’t take an answer"
    );
    await expect(answer(responseId, otherQuestion, "hi")).rejects.toThrow(
      "Question not found."
    );
  });

  it("replaces an answer and clears it with null", async () => {
    const { answer, answersOf, score, start } = await setupBranching();
    const responseId = await start();

    await answer(responseId, score, 4);
    await answer(responseId, score, 9);
    expect((await answersOf(responseId)).map((a) => a.value)).toEqual([9]);

    expect(await answer(responseId, score, null)).toBeNull();
    expect(await answersOf(responseId)).toHaveLength(0);
  });
});

describe("completing on a branching flow", () => {
  it("requires the questions on the respondent’s own path", async () => {
    const { answer, complete, fix, score, start } = await setupBranching();
    const responseId = await start();
    await answer(responseId, score, 9);
    await answer(responseId, fix, "Nothing, but answered anyway");

    await expect(complete(responseId)).rejects.toThrow(
      "Answer “What do you love?” before finishing."
    );
  });

  it("stores the reached ending and drops answers left off the final path", async () => {
    const { answer, answersOf, complete, fix, love, score, start, t } =
      await setupBranching();
    const responseId = await start();
    await answer(responseId, score, 9);
    await answer(responseId, love, "The editor");
    await answer(responseId, score, 3);
    await answer(responseId, fix, "Load times");

    expect(await complete(responseId)).toEqual({
      endingId: DETRACTOR_ENDING.id,
    });

    const kept = await answersOf(responseId);
    expect(kept.map((a) => a.questionId).sort()).toEqual([fix, score].sort());
    expect(await t.run((ctx) => ctx.db.get(responseId))).toMatchObject({
      endingId: DETRACTOR_ENDING.id,
      status: "completed",
    });
  });

  it("queues a survey.response.completed webhook for subscribed endpoints", async () => {
    const { answer, complete, fix, organizationId, score, start, t } =
      await setupBranching();
    await t.run((ctx) =>
      ctx.db.insert("organizationWebhooks", {
        consecutiveFailures: 0,
        createdAt: Date.now(),
        events: ["survey.response.completed"],
        isActive: true,
        organizationId,
        secret: "s".repeat(64),
        updatedAt: Date.now(),
        url: "https://hooks.example.com/reflet",
      })
    );
    const responseId = await start();
    await answer(responseId, score, 1);
    await answer(responseId, fix, "Pricing");
    await complete(responseId);

    const deliveries = await t.run((ctx) =>
      ctx.db.query("webhookDeliveries").collect()
    );
    expect(deliveries).toEqual([
      expect.objectContaining({
        event: "survey.response.completed",
        surveyResponseId: responseId,
      }),
    ]);
  });
});

describe("leaving a survey", () => {
  it("dismissing abandons the response and stops further answers", async () => {
    const { answer, organizationId, score, start, t } = await setupBranching();
    const responseId = await start();

    await t.mutation(internal.surveys.responses.dismissResponse, {
      organizationId,
      responseId,
    });

    expect(await t.run((ctx) => ctx.db.get(responseId))).toMatchObject({
      status: "abandoned",
    });
    await expect(answer(responseId, score, 5)).rejects.toThrow(
      "no longer accepting answers"
    );
  });

  it("takes half an hour without an answer to count as left", async () => {
    const { score, seedResponse, statusOf, sweep } = await setupLeaving();
    const neverAnswered = await seedResponse({ startedMinutesAgo: 31 });
    const stoppedAnswering = await seedResponse({
      answers: [[score, 40]],
      startedMinutesAgo: 90,
    });
    const slowButAnswering = await seedResponse({
      answers: [[score, 5]],
      startedMinutesAgo: 90,
    });
    const justStarted = await seedResponse({ startedMinutesAgo: 29 });

    await sweep();

    expect(await statusOf(neverAnswered)).toBe("abandoned");
    expect(await statusOf(stoppedAnswering)).toBe("abandoned");
    expect(await statusOf(slowButAnswering)).toBe("in_progress");
    expect(await statusOf(justStarted)).toBe("in_progress");
  });

  it("lets a person who comes back answer on and finish", async () => {
    const { answer, complete, fix, score, seedResponse, statusOf, sweep } =
      await setupLeaving();
    const responseId = await seedResponse({ startedMinutesAgo: 60 });
    await sweep();

    await answer(responseId, score, 2);
    expect(await statusOf(responseId)).toBe("in_progress");
    await answer(responseId, fix, "Load times");
    await complete(responseId);
    expect(await statusOf(responseId)).toBe("completed");
  });

  it("closing the survey after the break still ends it for good", async () => {
    const { answer, organizationId, score, seedResponse, sweep, t } =
      await setupLeaving();
    const responseId = await seedResponse({ startedMinutesAgo: 60 });
    await sweep();

    await t.mutation(internal.surveys.responses.dismissResponse, {
      organizationId,
      responseId,
    });

    await expect(answer(responseId, score, 5)).rejects.toThrow(
      "no longer accepting answers"
    );
  });

  it("looks past a full batch of people who are still answering", async () => {
    const { score, seedResponse, statusOf, sweep } = await setupLeaving();
    for (let index = 0; index < 101; index++) {
      await seedResponse({ answers: [[score, 1]], startedMinutesAgo: 120 });
    }
    const left = await seedResponse({ startedMinutesAgo: 60 });

    await sweep();

    expect(await statusOf(left)).toBe("abandoned");
  });
});
