import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireOrgMember } from "../shared/access";
import { goneError } from "../shared/gone";
import {
  computeSurveyAnalytics,
  surveyAnalyticsValidator,
} from "./lib/insights/analytics_stats";
import { surveyPeriodValidator } from "./lib/insights/periods";

/** All time by default. Periods start at midnight UTC and count today. */
export const getAnalytics = query({
  args: {
    period: v.optional(surveyPeriodValidator),
    surveyId: v.id("surveys"),
  },
  handler: async (ctx, args) => {
    const survey = await ctx.db.get(args.surveyId);
    if (!survey) {
      throw goneError("survey");
    }
    await requireOrgMember(ctx, survey.organizationId);
    return await computeSurveyAnalytics(ctx, survey, args.period);
  },
  returns: surveyAnalyticsValidator,
});
