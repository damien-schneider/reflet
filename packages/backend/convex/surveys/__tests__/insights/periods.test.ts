/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../_generated/api";
import {
  DAY_MS,
  MINUTE_MS,
  NOW,
  setupFeedbackSurvey,
} from "./feedback_survey.fixture";

const FIRST_OF_7_DAYS = Date.parse("2026-12-08T00:00:00Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

const setup = async () => {
  const seeded = await setupFeedbackSurvey();
  const { member, surveyId, t } = seeded;
  await t.run((ctx) =>
    ctx.db.patch(surveyId, {
      completedCount: 40,
      completionRate: 80,
      responseCount: 50,
    })
  );
  const analytics = (period?: "7d" | "30d" | "90d" | "all") =>
    member.query(api.surveys.analytics.getAnalytics, { period, surveyId });
  return { ...seeded, analytics };
};

describe("analytics of a period", () => {
  it("starts at midnight UTC and counts only responses started since", async () => {
    const { analytics, respond, score } = await setup();
    await respond([[score, 2]], { startedAt: FIRST_OF_7_DAYS - 1 });
    await respond([[score, 9]], { startedAt: FIRST_OF_7_DAYS });
    await respond([[score, 10]], { startedAt: NOW - MINUTE_MS });
    await respond([], { startedAt: NOW - DAY_MS, status: "abandoned" });

    const week = await analytics("7d");

    expect(week).toMatchObject({
      abandonedResponses: 1,
      completedResponses: 2,
      completionRate: 67,
      firstResponseAt: FIRST_OF_7_DAYS,
      isTotalCapped: false,
      nps: { detractors: 0, promoters: 2, score: 100, total: 2 },
      period: "7d",
      sampledResponses: null,
      totalResponses: 3,
    });
    expect(week.responsesByDay).toHaveLength(7);
    expect(week.responsesByDay[0]).toEqual({
      completed: 1,
      date: "2026-12-08",
      started: 1,
    });
    expect((await analytics("30d")).totalResponses).toBe(4);
    expect((await analytics("30d")).responsesByDay).toHaveLength(30);
    expect((await analytics("90d")).responsesByDay).toHaveLength(90);
  });

  it("covers all time by default, with the survey’s stored totals", async () => {
    const { analytics, respond, score } = await setup();
    await respond([[score, 2]], { startedAt: NOW - 200 * DAY_MS });

    const allTime = await analytics();

    expect(allTime).toMatchObject({
      completedResponses: 40,
      completionRate: 80,
      firstResponseAt: NOW - 200 * DAY_MS,
      period: "all",
      totalResponses: 50,
    });
    expect(allTime.responsesByDay).toHaveLength(30);
    expect(await analytics("all")).toEqual(allTime);
  });

  it("compares the last 7 days with the 7 before, whatever the period", async () => {
    const { analytics, respond } = await setup();
    await respond([], { startedAt: NOW });
    await respond([], { startedAt: FIRST_OF_7_DAYS });
    await respond([], { startedAt: FIRST_OF_7_DAYS - 1 });
    await respond([], { startedAt: FIRST_OF_7_DAYS - 7 * DAY_MS });
    await respond([], { startedAt: FIRST_OF_7_DAYS - 7 * DAY_MS - 1 });

    const expected = { last7Days: 2, previous7Days: 2 };
    expect((await analytics("7d")).weekOverWeek).toEqual(expected);
    expect((await analytics()).weekOverWeek).toEqual(expected);
  });

  it("says so when a period has more responses than one read allows", async () => {
    const { analytics, organizationId, surveyId, t } = await setup();
    await t.run(async (ctx) => {
      for (let index = 0; index < 2001; index++) {
        await ctx.db.insert("surveyResponses", {
          organizationId,
          startedAt: NOW - index,
          status: "abandoned",
          surveyId,
        });
      }
    });

    expect(await analytics("7d")).toMatchObject({
      isTotalCapped: true,
      sampledResponses: 2000,
      totalResponses: 2000,
      weekOverWeek: null,
    });
  });

  it("exports only the period’s responses", async () => {
    const { member, respond, score, surveyId } = await setup();
    await respond([[score, 2]], { startedAt: FIRST_OF_7_DAYS - 1 });
    const recentId = await respond([[score, 9]]);

    const week = await member.query(api.surveys.queries.exportResponses, {
      period: "7d",
      surveyId,
    });
    const all = await member.query(api.surveys.queries.exportResponses, {
      surveyId,
    });

    expect(week.rows.map(({ responseId }) => responseId)).toEqual([recentId]);
    expect(all.rows).toHaveLength(2);
  });
});

describe("the survey list", () => {
  it("counts each survey’s responses of the last 7 days", async () => {
    const { member, organizationId, respond } = await setup();
    const week = async () => {
      const surveys = await member.query(api.surveys.queries.list, {
        organizationId,
      });
      return surveys.map(({ responsesLast7Days }) => responsesLast7Days);
    };
    expect(await week()).toEqual([{ count: 0, isCapped: false }]);

    await respond([], { startedAt: FIRST_OF_7_DAYS - 1 });
    await respond([], { startedAt: FIRST_OF_7_DAYS });
    await respond([]);

    expect(await week()).toEqual([{ count: 2, isCapped: false }]);
  });
});
