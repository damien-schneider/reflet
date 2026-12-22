/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../_generated/api";
import { insertQuestion } from "../survey_seed.fixture";
import { NOW, setupFeedbackSurvey } from "./feedback_survey.fixture";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

const setup = async () => {
  const seeded = await setupFeedbackSurvey();
  const { member, surveyId } = seeded;
  const stats = async () => {
    const { questionStats } = await member.query(
      api.surveys.analytics.getAnalytics,
      { surveyId }
    );
    return questionStats;
  };
  const outcomes = async () =>
    (await stats()).map(
      ({ answered, left, seen, skipped, stillAnswering }) => ({
        answered,
        left,
        seen,
        skipped,
        stillAnswering,
      })
    );
  return { ...seeded, outcomes, stats };
};

const counts = (outcome: {
  answered?: number;
  left?: number;
  skipped?: number;
  stillAnswering?: number;
}) => {
  const { answered = 0, left = 0, skipped = 0, stillAnswering = 0 } = outcome;
  return {
    answered,
    left,
    seen: answered + skipped + left + stillAnswering,
    skipped,
    stillAnswering,
  };
};

describe("what happened at each step", () => {
  it("tells answered, skipped, left and still answering apart", async () => {
    const { contact, outcomes, reason, respond, score } = await setup();
    await respond([
      [score, 9],
      [reason, "Fast"],
      [contact, true],
    ]);
    await respond([
      [score, 3],
      [contact, false],
    ]);
    await respond([[score, 8]], { status: "abandoned" });
    await respond([[score, 7]], { status: "in_progress" });
    await respond([], { status: "abandoned" });

    expect(await outcomes()).toEqual([
      counts({ answered: 4, left: 1 }),
      counts({ answered: 4 }),
      counts({ answered: 1, left: 1, skipped: 1, stillAnswering: 1 }),
      counts({ answered: 2 }),
    ]);
  });

  it("counts only the people who left as drop-offs, never those still answering", async () => {
    const { reason, respond, score, stats } = await setup();
    await respond([[score, 8]], { status: "abandoned" });
    await respond([[score, 7]], { status: "in_progress" });
    await respond([[score, 7]]);

    expect((await stats()).find((s) => s.questionId === reason)).toMatchObject({
      answered: 0,
      dropOffs: 1,
      left: 1,
      reached: 2,
      seen: 3,
      stillAnswering: 1,
    });
  });

  it("is all zeros before anyone responds", async () => {
    const { member, outcomes, surveyId } = await setup();

    expect(await outcomes()).toEqual(
      Array.from({ length: 4 }, () => counts({}))
    );
    expect(
      await member.query(api.surveys.analytics.getAnalytics, { surveyId })
    ).toMatchObject({
      completionRate: 0,
      firstResponseAt: null,
      isTotalCapped: false,
      medianCompletionMs: null,
      weekOverWeek: { last7Days: 0, previous7Days: 0 },
    });
  });

  it("does not count a question added later, or one made required later, as skipped", async () => {
    const { organizationId, outcomes, reason, respond, score, surveyId, t } =
      await setup();
    await respond([[score, 9]]);
    await respond([[score, 9]], { status: "abandoned" });
    await t.run(async (ctx) => {
      await ctx.db.patch(reason, { required: true });
      await insertQuestion(
        ctx,
        { organizationId, surveyId },
        { order: 4, title: "Anything else?", type: "text" }
      );
    });

    expect(await outcomes()).toEqual([
      counts({ answered: 2 }),
      counts({ answered: 2 }),
      counts({ left: 1 }),
      counts({ skipped: 1 }),
      counts({}),
    ]);
  });

  it("forgets a deleted question even while its answers are still stored", async () => {
    const { member, outcomes, reason, respond, score, surveyId, t } =
      await setup();
    await respond([
      [score, 9],
      [reason, "Fast"],
    ]);
    await t.run((ctx) => ctx.db.delete(reason));

    expect(await outcomes()).toEqual([
      counts({ answered: 1 }),
      counts({ answered: 1 }),
      counts({ skipped: 1 }),
    ]);
    expect(
      await member.query(api.surveys.queries.listQuestionAnswers, {
        paginationOpts: { cursor: null, numItems: 10 },
        questionId: reason,
      })
    ).toMatchObject({ isDone: true, page: [] });
    const { rows } = await member.query(api.surveys.queries.exportResponses, {
      surveyId,
    });
    expect(rows.map(({ answers }) => answers)).toEqual([{ [score]: 9 }]);
  });
});

describe("quotes", () => {
  it("link to their response and carry the score given just before", async () => {
    const { reason, respond, score, stats } = await setup();
    const responseId = await respond([
      [score, 4],
      [reason, "Too slow"],
    ]);

    expect(
      (await stats()).find((s) => s.questionId === reason)?.recentTextAnswers
    ).toEqual([
      {
        _id: expect.any(String),
        answeredAt: NOW + 2,
        precedingScore: {
          max: 10,
          questionId: score,
          questionType: "nps",
          value: 4,
        },
        responseId,
        value: "Too slow",
      },
    ]);
  });

  it("carry no score when none was asked before", async () => {
    const { reason, respond, score, stats, t } = await setup();
    await t.run((ctx) => ctx.db.patch(score, { order: 5 }));
    await respond([
      [reason, "Too slow"],
      [score, 4],
    ]);

    expect(
      (await stats()).find((s) => s.questionId === reason)
        ?.recentTextAnswers?.[0]?.precedingScore
    ).toBeNull();
  });
});

describe("choices with an open Other", () => {
  it("counts every free answer, beyond the ones listed", async () => {
    const { organizationId, respond, stats, surveyId, t } = await setup();
    const choice = await t.run((ctx) =>
      insertQuestion(
        ctx,
        { organizationId, surveyId },
        {
          config: { allowOther: true, choices: ["Speed"] },
          order: -1,
          title: "What do you love?",
          type: "single_choice",
        }
      )
    );
    for (let index = 0; index < 55; index++) {
      await respond([[choice, `Other ${index}`]]);
    }
    await respond([[choice, "Speed"]]);

    const [choiceStats] = await stats();
    expect(choiceStats).toMatchObject({
      distribution: [{ count: 1, label: "Speed" }],
      otherAnswerCount: 55,
    });
    expect(choiceStats?.otherAnswers).toHaveLength(50);
  });
});
