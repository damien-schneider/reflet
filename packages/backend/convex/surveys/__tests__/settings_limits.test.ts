/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import { seedBranchingSurvey } from "./branching_seed.fixture";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };

async function setup() {
  const t = setupTest({ authUsers: [ADMIN] });
  const seeded = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "owner",
      userId: ADMIN._id,
    });
    return seedBranchingSurvey(ctx, organizationId, { status: "draft" });
  });
  const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  return { ...seeded, admin, t };
}

describe("numeric survey settings", () => {
  it("rejects targeting numbers clients can't honour, keeping the stored ones", async () => {
    const { admin, surveyId, t } = await setup();
    const update = (settings: {
      display?: { frequency: "recurring"; recontactDays: number };
      triggerConfig?: { delayMs?: number; sampleRate?: number };
    }) =>
      admin.mutation(api.surveys.mutations.update, { surveyId, ...settings });

    await expect(update({ triggerConfig: { sampleRate: 0 } })).rejects.toThrow(
      "whole percentage from 1 to 100"
    );
    await expect(
      update({ triggerConfig: { sampleRate: 150 } })
    ).rejects.toThrow("whole percentage from 1 to 100");
    await expect(update({ triggerConfig: { delayMs: -1000 } })).rejects.toThrow(
      "The delay must be 0 seconds or more."
    );
    await expect(
      update({ display: { frequency: "recurring", recontactDays: 0.5 } })
    ).rejects.toThrow("Days between showings must be a whole number");

    await update({ triggerConfig: { delayMs: 0, sampleRate: 25 } });
    const survey = await t.run((ctx) => ctx.db.get(surveyId));
    expect(survey?.triggerConfig).toEqual({ delayMs: 0, sampleRate: 25 });
  });

  it("rejects a character limit or scale that respondents couldn't answer", async () => {
    const { admin, fix, surveyId, t } = await setup();

    await expect(
      admin.mutation(api.surveys.mutations.updateQuestion, {
        config: { maxLength: 0 },
        questionId: fix,
      })
    ).rejects.toThrow("The character limit must be a whole number from 1");
    await expect(
      admin.mutation(api.surveys.mutations.insertSteps, {
        drafts: [
          {
            config: { maxValue: 1, minValue: 5 },
            required: false,
            title: "Rate us",
            type: "rating",
          },
        ],
        surveyId,
      })
    ).rejects.toThrow("A scale must use whole numbers");

    await admin.mutation(api.surveys.mutations.updateQuestion, {
      config: { maxLength: 280 },
      questionId: fix,
    });
    const question = await t.run((ctx) => ctx.db.get(fix));
    expect(question?.config).toEqual({ maxLength: 280 });
  });
});
