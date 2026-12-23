/// <reference types="vite/client" />
import type { PaginationOptions } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { insertQuestion } from "../survey_seed.fixture";
import { DAY_MS, NOW, setupFeedbackSurvey } from "./feedback_survey.fixture";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

const FIRST_PAGE: PaginationOptions = { cursor: null, numItems: 10 };

const setup = async () => {
  const seeded = await setupFeedbackSurvey();
  const answersTo = (
    questionId: Id<"surveyQuestions">,
    {
      period,
      ...paginationOpts
    }: PaginationOptions & {
      period?: "7d" | "30d" | "90d" | "all";
    } = FIRST_PAGE
  ) =>
    seeded.member.query(api.surveys.queries.listQuestionAnswers, {
      paginationOpts,
      period,
      questionId,
    });
  return { ...seeded, answersTo };
};

describe("answers to one question", () => {
  it("come newest first with who answered and their score", async () => {
    const { answersTo, organizationId, reason, respond, score, t } =
      await setup();
    const externalUserId = await t.run((ctx) =>
      ctx.db.insert("externalUsers", {
        createdAt: NOW,
        email: "ada@example.com",
        externalId: "customer-1",
        lastSeenAt: NOW,
        name: "Ada",
        organizationId,
      })
    );
    const olderId = await respond(
      [
        [score, 4],
        [reason, "Too slow"],
      ],
      { externalUserId, startedAt: NOW - 2 * DAY_MS }
    );
    const newerId = await respond(
      [
        [score, 9],
        [reason, "Love it"],
      ],
      { respondentId: "visitor-1", status: "in_progress" }
    );
    await respond([[score, 5]]);
    await respond([
      [score, 5],
      [reason, "  "],
    ]);

    const { page } = await answersTo(reason);

    expect(page).toMatchObject([
      {
        precedingScore: { max: 10, questionType: "nps", value: 9 },
        respondent: { id: "visitor-1", identified: false },
        responseId: newerId,
        responseStatus: "in_progress",
        value: "Love it",
      },
      {
        precedingScore: { value: 4 },
        respondent: {
          email: "ada@example.com",
          id: "customer-1",
          identified: true,
          name: "Ada",
        },
        responseId: olderId,
        value: "Too slow",
      },
    ]);
  });

  it("can be paged and limited to a period", async () => {
    const { answersTo, reason, respond, score } = await setup();
    for (const daysAgo of [0, 1, 2, 40]) {
      await respond(
        [
          [score, 5],
          [reason, `${daysAgo} days ago`],
        ],
        { startedAt: NOW - daysAgo * DAY_MS }
      );
    }

    const first = await answersTo(reason, {
      cursor: null,
      numItems: 2,
      period: "30d",
    });
    const second = await answersTo(reason, {
      cursor: first.continueCursor,
      numItems: 2,
      period: "30d",
    });

    expect(first.page.map(({ value }) => value)).toEqual([
      "0 days ago",
      "1 days ago",
    ]);
    expect(second.page.map(({ value }) => value)).toEqual(["2 days ago"]);
    expect(second.isDone).toBe(true);
    expect((await answersTo(reason)).page).toHaveLength(4);
  });

  it("leave out answers from a branch the respondent went back on", async () => {
    const { answersTo, contact, reason, respond, score, t } = await setup();
    await t.run((ctx) =>
      ctx.db.patch(score, {
        logic: [
          {
            id: "happy",
            operator: "greater_than",
            target: { kind: "question", questionId: contact },
            value: 8,
          },
        ],
      })
    );
    await respond([
      [score, 10],
      [reason, "Was a 3 before going back"],
      [contact, true],
    ]);

    expect((await answersTo(reason)).page).toEqual([]);
    expect((await answersTo(contact)).page).toHaveLength(1);
  });

  it("are for the workspace only", async () => {
    const { outsider, reason, respond, score, t } = await setup();
    await respond([
      [score, 4],
      [reason, "Too slow"],
    ]);
    const args = { paginationOpts: FIRST_PAGE, questionId: reason };

    await expect(
      outsider.query(api.surveys.queries.listQuestionAnswers, args)
    ).rejects.toThrow("access");
    await expect(
      t.query(api.surveys.queries.listQuestionAnswers, args)
    ).rejects.toThrow();
  });
});

describe("one response in full", () => {
  it("shows every step the respondent saw, in order", async () => {
    const { contact, intro, member, reason, respond, score, surveyId } =
      await setup();
    const completedId = await respond([
      [score, 9],
      [contact, true],
    ]);
    const leftId = await respond([[score, 3]], { status: "abandoned" });

    expect(
      await member.query(api.surveys.queries.getResponse, {
        responseId: completedId,
      })
    ).toMatchObject({
      _id: completedId,
      completedAt: NOW + 60_000,
      durationMs: 60_000,
      ending: { id: "thanks", title: "Thanks" },
      status: "completed",
      steps: [
        { outcome: "passed", questionId: intro, questionType: "statement" },
        { outcome: "answered", questionId: score, value: 9 },
        { outcome: "skipped", questionId: reason, value: null },
        { outcome: "answered", questionId: contact, value: true },
      ],
      surveyId,
    });
    expect(
      await member.query(api.surveys.queries.getResponse, {
        responseId: leftId,
      })
    ).toMatchObject({
      durationMs: null,
      ending: null,
      steps: [
        { outcome: "passed" },
        { outcome: "answered", value: 3 },
        { outcome: "left", questionId: reason },
      ],
    });
  });

  it("keeps the labels needed to read an answer", async () => {
    const { member, organizationId, respond, surveyId, t } = await setup();
    const rating = await t.run((ctx) =>
      insertQuestion(
        ctx,
        { organizationId, surveyId },
        {
          config: { maxValue: 5, ratingStyle: "emoji" },
          order: -1,
          title: "How was it?",
          type: "rating",
        }
      )
    );
    const responseId = await respond([[rating, 4]], { status: "in_progress" });

    const response = await member.query(api.surveys.queries.getResponse, {
      responseId,
    });

    expect(response?.steps).toMatchObject([
      {
        config: { maxValue: 5, ratingStyle: "emoji" },
        outcome: "answered",
        questionTitle: "How was it?",
        value: 4,
      },
      { outcome: "answering", questionType: "statement" },
    ]);
  });

  it("is null for a broken link and for people outside the workspace", async () => {
    const { member, outsider, respond, surveyId, t } = await setup();
    const responseId = await respond([]);
    const getResponse = api.surveys.queries.getResponse;

    expect(await member.query(getResponse, { responseId: "nope" })).toBeNull();
    expect(
      await member.query(getResponse, { responseId: surveyId })
    ).toBeNull();
    expect(await outsider.query(getResponse, { responseId })).toBeNull();
    expect(await t.query(getResponse, { responseId })).toBeNull();
  });
});
