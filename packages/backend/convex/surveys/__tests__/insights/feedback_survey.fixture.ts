import type { AnswerValue } from "@reflet/survey-core";
import type { Doc, Id } from "../../../_generated/dataModel";
import { setupTest } from "../../../test.helpers";
import {
  insertQuestion,
  insertResponse,
  insertSurvey,
  SURVEY_TEST_USERS,
  setupSurveyTest,
} from "../survey_seed.fixture";

export const NOW = Date.parse("2026-12-14T12:00:00Z");
export const DAY_MS = 86_400_000;
export const MINUTE_MS = 60_000;

/** A short survey in one line: welcome, required score, optional reason, optional contact. */
export const setupFeedbackSurvey = async () => {
  const seeded = await setupSurveyTest(
    setupTest({ authUsers: SURVEY_TEST_USERS })
  );
  const { organizationId, t } = seeded;
  const ids = await t.run(async (ctx) => {
    const surveyId = await insertSurvey(ctx, organizationId, {
      endings: [{ id: "thanks", title: "Thanks" }],
    });
    const survey = { organizationId, surveyId };
    return {
      contact: await insertQuestion(ctx, survey, {
        order: 3,
        title: "Can we contact you?",
        type: "boolean",
      }),
      intro: await insertQuestion(ctx, survey, {
        order: 0,
        title: "Welcome",
        type: "statement",
      }),
      reason: await insertQuestion(ctx, survey, {
        order: 2,
        title: "Why?",
        type: "text",
      }),
      score: await insertQuestion(ctx, survey, {
        order: 1,
        required: true,
        title: "How likely are you to recommend us?",
        type: "nps",
      }),
      surveyId,
    };
  });
  const respond = (
    answers: [Id<"surveyQuestions">, AnswerValue][],
    {
      startedAt = NOW,
      status = "completed",
      ...fields
    }: Partial<Doc<"surveyResponses">> = {}
  ) =>
    t.run((ctx) =>
      insertResponse(
        ctx,
        { organizationId, surveyId: ids.surveyId },
        {
          answers,
          fields: {
            completedAt:
              status === "completed" ? startedAt + MINUTE_MS : undefined,
            ...fields,
          },
          startedAt,
          status,
        }
      )
    );
  return { ...seeded, ...ids, respond };
};
