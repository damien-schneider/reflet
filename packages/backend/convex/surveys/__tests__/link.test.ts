/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { api, internal } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import { PROMOTER_ENDING, seedBranchingSurvey } from "./branching_seed.fixture";

async function setup(linkEnabled = true) {
  // Custom colors are a Pro feature; a free organization shows the default.
  const t = setupTest({ stripeSubscriptionStatus: "active" });
  const seeded = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx, {
      name: "Acme",
      primaryColor: "#ff5500",
    });
    return {
      organizationId,
      ...(await seedBranchingSurvey(ctx, organizationId, { linkEnabled })),
    };
  });
  return { ...seeded, t };
}

describe("hosted link surveys", () => {
  it("serves only link-enabled, open surveys with the organization’s branding", async () => {
    const { surveyId, t } = await setup();

    const page = await t.query(api.surveys.link.get, {
      respondentId: "visitor",
      surveyId,
    });
    expect(page).toMatchObject({
      alreadyCompleted: false,
      availability: "open",
      organization: { name: "Acme", primaryColor: "#ff5500" },
      survey: { _id: surveyId },
    });
    if (page?.availability !== "open") {
      throw new Error("Expected the open survey page");
    }
    expect(page.survey.questions).toHaveLength(3);

    await t.run((ctx) => ctx.db.patch(surveyId, { linkEnabled: false }));
    expect(
      await t.query(api.surveys.link.get, { respondentId: "visitor", surveyId })
    ).toBeNull();
    expect(
      await t.query(api.surveys.link.get, {
        respondentId: "visitor",
        surveyId: "garbage",
      })
    ).toBeNull();
  });

  it("runs a full response on the link channel and remembers completion", async () => {
    const { love, score, surveyId, t } = await setup();

    const { responseId } = await t.mutation(api.surveys.link.start, {
      respondentId: "visitor",
      surveyId,
    });
    await t.mutation(api.surveys.link.answer, {
      questionId: score,
      responseId,
      value: 10,
    });
    await t.mutation(api.surveys.link.answer, {
      questionId: love,
      responseId,
      value: "Speed",
    });
    expect(await t.mutation(api.surveys.link.complete, { responseId })).toEqual(
      { endingId: PROMOTER_ENDING.id }
    );

    expect(await t.run((ctx) => ctx.db.get(responseId))).toMatchObject({
      channel: "link",
      status: "completed",
    });
    expect(
      await t.query(api.surveys.link.get, { respondentId: "visitor", surveyId })
    ).toMatchObject({ alreadyCompleted: true });
    await expect(
      t.mutation(api.surveys.link.start, { respondentId: "visitor", surveyId })
    ).rejects.toThrow("already answered");
  });

  it("refuses to start when links are off", async () => {
    const { surveyId, t } = await setup(false);

    await expect(
      t.mutation(api.surveys.link.start, { respondentId: "visitor", surveyId })
    ).rejects.toThrow("Survey not found.");
  });

  it("tells visitors why an enabled link is closed, without the questions", async () => {
    const { surveyId, t } = await setup();
    const page = () =>
      t.query(api.surveys.link.get, { respondentId: "visitor", surveyId });
    const opensAt = Date.now() + 86_400_000;

    await t.run((ctx) => ctx.db.patch(surveyId, { startsAt: opensAt }));
    expect(await page()).toEqual({
      availability: "closed",
      closure: "not_started",
      opensAt,
      organization: expect.objectContaining({ name: "Acme" }),
    });

    await t.run((ctx) =>
      ctx.db.patch(surveyId, { endsAt: Date.now() - 1000, startsAt: 0 })
    );
    expect(await page()).toMatchObject({ closure: "ended" });

    await t.run((ctx) =>
      ctx.db.patch(surveyId, {
        completedCount: 3,
        endsAt: undefined,
        maxResponses: 3,
      })
    );
    expect(await page()).toMatchObject({ closure: "full" });

    await t.run((ctx) => ctx.db.patch(surveyId, { status: "paused" }));
    expect(await page()).toMatchObject({ closure: "not_accepting" });
  });

  it("keeps link and in-app responses apart", async () => {
    const { organizationId, score, surveyId, t } = await setup();
    const linkRun = await t.mutation(api.surveys.link.start, {
      respondentId: "visitor",
      surveyId,
    });
    const inAppResponse = await t.mutation(
      internal.surveys.responses.startResponse,
      { organizationId, respondentId: "widget-user", surveyId }
    );

    await expect(
      t.mutation(api.surveys.link.answer, {
        questionId: score,
        responseId: inAppResponse,
        value: 3,
      })
    ).rejects.toThrow("Response not found.");
    await expect(
      t.mutation(internal.surveys.responses.submitAnswer, {
        organizationId,
        questionId: score,
        responseId: linkRun.responseId,
        value: 3,
      })
    ).rejects.toThrow("Response not found.");
  });
});

describe("opening the link again", () => {
  const visitor = "visitor";

  it("carries on with the answers given before, and counts the person once", async () => {
    const { score, surveyId, t } = await setup();
    const open = () =>
      t.mutation(api.surveys.link.start, { respondentId: visitor, surveyId });
    const first = await open();
    expect(first.answers).toEqual([]);
    await t.mutation(api.surveys.link.answer, {
      questionId: score,
      responseId: first.responseId,
      value: 9,
    });

    expect(await open()).toEqual({
      answers: [{ questionId: score, value: 9 }],
      responseId: first.responseId,
    });
    expect(await t.run((ctx) => ctx.db.get(surveyId))).toMatchObject({
      responseCount: 1,
    });
  });

  it("also after they were marked as gone", async () => {
    const { surveyId, t } = await setup();
    const open = () =>
      t.mutation(api.surveys.link.start, { respondentId: visitor, surveyId });
    const { responseId } = await open();
    await t.run((ctx) => ctx.db.patch(responseId, { status: "abandoned" }));
    expect((await open()).responseId).toBe(responseId);
  });

  it("starts again for somebody else, and for another round of a recurring survey", async () => {
    const { surveyId, t } = await setup();
    await t.run((ctx) =>
      ctx.db.patch(surveyId, {
        display: { frequency: "recurring", recontactDays: 30 },
      })
    );
    const open = (respondentId: string) =>
      t.mutation(api.surveys.link.start, { respondentId, surveyId });
    const { responseId } = await open(visitor);
    expect((await open("somebody else")).responseId).not.toBe(responseId);

    await t.run((ctx) => ctx.db.patch(responseId, { status: "completed" }));
    expect((await open(visitor)).responseId).not.toBe(responseId);
  });
});

describe("link survey throttling", () => {
  it("caps how often one response can be completed per minute", async () => {
    const { love, score, surveyId, t } = await setup();
    const { responseId } = await t.mutation(api.surveys.link.start, {
      respondentId: "visitor",
      surveyId,
    });
    await t.mutation(api.surveys.link.answer, {
      questionId: score,
      responseId,
      value: 10,
    });
    await t.mutation(api.surveys.link.answer, {
      questionId: love,
      responseId,
      value: "Speed",
    });
    const completesPerMinute = 5;
    for (let attempt = 0; attempt < completesPerMinute; attempt++) {
      await t.mutation(api.surveys.link.complete, { responseId });
    }

    await expect(
      t.mutation(api.surveys.link.complete, { responseId })
    ).rejects.toThrow("Too many requests");
  });
});
