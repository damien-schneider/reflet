import { paginationResultValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internalQuery } from "../_generated/server";
import {
  computeSurveyAnalytics,
  surveyAnalyticsValidator,
} from "../surveys/lib/insights/analytics_stats";
import {
  paginateResponses,
  responseRowValidator,
  toResponseRows,
} from "../surveys/lib/insights/response_rows";
import { responseStatusValidator } from "../surveys/tableFields";
import { loadOwnedSurvey } from "./survey";

const DEFAULT_RESPONSE_PAGE_SIZE = 50;

export const getAnalytics = internalQuery({
  args: {
    organizationId: v.id("organizations"),
    surveyId: v.id("surveys"),
  },
  handler: async (ctx, args) =>
    await computeSurveyAnalytics(ctx, await loadOwnedSurvey(ctx, args)),
  returns: surveyAnalyticsValidator,
});

export const listResponses = internalQuery({
  args: {
    cursor: v.optional(v.union(v.string(), v.null())),
    limit: v.optional(v.number()),
    organizationId: v.id("organizations"),
    status: v.optional(responseStatusValidator),
    surveyId: v.id("surveys"),
  },
  handler: async (ctx, args) => {
    const survey = await loadOwnedSurvey(ctx, args);
    const page = await paginateResponses(ctx, {
      paginationOpts: {
        cursor: args.cursor ?? null,
        numItems: args.limit ?? DEFAULT_RESPONSE_PAGE_SIZE,
      },
      status: args.status,
      surveyId: survey._id,
    }).catch((error: unknown) => {
      // Only Convex can read a cursor, so only using it tells whether it is one.
      throw args.cursor ? new ConvexError("Invalid cursor") : error;
    });
    return await toResponseRows(ctx, survey._id, page);
  },
  returns: paginationResultValidator(responseRowValidator),
});
