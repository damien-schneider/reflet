import { displayOf } from "@reflet/survey-core";
import { ConvexError, v } from "convex/values";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { getEffectiveBranding } from "../organizations/branding";
import {
  getPortalAppearance,
  portalAppearanceValidator,
} from "../organizations/portal_appearance";
import { rateLimiter } from "../shared/rate_limits";
import {
  respondentHistory,
  surveyClosedReason,
  surveyClosure,
} from "./respondent/eligibility";
import {
  loadSortedQuestions,
  toPublicSurvey,
} from "./respondent/public_survey";
import {
  completeSurveyResponse,
  loadChannelResponse,
  loadUnfinishedResponse,
  saveAnswer,
  startSurveyResponse,
} from "./respondent/respond";
import {
  answerValueValidator,
  publicSurveyValidator,
  surveyClosureValidator,
} from "./tableFields";

const MAX_RESPONDENT_ID_LENGTH = 200;

const linkOrganizationValidator = v.object({
  /** Whether there is a portal to link to. */
  isPublic: v.boolean(),
  logo: v.optional(v.string()),
  name: v.string(),
  /** How the workspace dresses its public pages. This is one of them. */
  portal: portalAppearanceValidator,
  primaryColor: v.optional(v.string()),
  slug: v.string(),
});

/**
 * The hosted page for a shared link. Unknown ids and links that are off stay
 * null; a link that is on but closed says why, so respondents know whether to
 * come back later.
 */
export const get = query({
  args: { respondentId: v.string(), surveyId: v.string() },
  handler: async (ctx, args) => {
    const surveyId = ctx.db.normalizeId("surveys", args.surveyId);
    const survey = surveyId ? await ctx.db.get(surveyId) : null;
    const organization = survey?.linkEnabled
      ? await ctx.db.get(survey.organizationId)
      : null;
    if (!(survey && organization)) {
      return null;
    }
    const branding = {
      isPublic: organization.isPublic,
      logo: organization.logo,
      name: organization.name,
      portal: await getPortalAppearance(ctx, organization),
      primaryColor: (await getEffectiveBranding(ctx, organization))
        .primaryColor,
      slug: organization.slug,
    };
    const closure = surveyClosure(survey, Date.now());
    if (closure) {
      return {
        availability: "closed" as const,
        closure,
        opensAt: closure === "not_started" ? survey.startsAt : undefined,
        organization: branding,
      };
    }
    const history = await respondentHistory(ctx, survey._id, {
      respondentId: args.respondentId,
    });
    return {
      alreadyCompleted: history.hasCompleted,
      availability: "open" as const,
      organization: branding,
      survey: toPublicSurvey(
        survey,
        await loadSortedQuestions(ctx, survey._id)
      ),
    };
  },
  returns: v.union(
    v.object({
      alreadyCompleted: v.boolean(),
      availability: v.literal("open"),
      organization: linkOrganizationValidator,
      survey: publicSurveyValidator,
    }),
    v.object({
      availability: v.literal("closed"),
      closure: surveyClosureValidator,
      opensAt: v.optional(v.number()),
      organization: linkOrganizationValidator,
    }),
    v.null()
  ),
});

const enforceLinkLimit = async (
  ctx: MutationCtx,
  name:
    | "surveyLinkAnswerPerResponse"
    | "surveyLinkCompletePerResponse"
    | "surveyLinkStartPerRespondent"
    | "surveyLinkStartPerSurvey",
  key: string
): Promise<void> => {
  const { ok } = await rateLimiter.limit(ctx, name, { key });
  if (!ok) {
    throw new ConvexError("Too many requests. Try again in a minute.");
  }
};

/** Opening the link again carries on with the answers given before, and counts nobody twice. */
export const start = mutation({
  args: { respondentId: v.string(), surveyId: v.id("surveys") },
  handler: async (ctx, args) => {
    if (
      args.respondentId.trim() === "" ||
      args.respondentId.length > MAX_RESPONDENT_ID_LENGTH
    ) {
      throw new ConvexError("Invalid respondent.");
    }
    const survey = await ctx.db.get(args.surveyId);
    if (!survey?.linkEnabled) {
      throw new ConvexError("Survey not found.");
    }
    const closedReason = surveyClosedReason(survey, Date.now());
    if (closedReason) {
      throw new ConvexError(closedReason);
    }
    const respondent = { respondentId: args.respondentId };
    const history = await respondentHistory(ctx, survey._id, respondent);
    const mayAnswerAgain = displayOf(survey.display).frequency === "recurring";
    if (history.hasCompleted && !mayAnswerAgain) {
      throw new ConvexError("You already answered this survey.");
    }
    const unfinished = await loadUnfinishedResponse(ctx, {
      channel: "link",
      respondentId: args.respondentId,
      surveyId: survey._id,
    });
    if (unfinished) {
      return unfinished;
    }
    await enforceLinkLimit(ctx, "surveyLinkStartPerSurvey", survey._id);
    await enforceLinkLimit(
      ctx,
      "surveyLinkStartPerRespondent",
      `${survey._id}:${args.respondentId}`
    );
    const responseId = await startSurveyResponse(ctx, {
      channel: "link",
      respondent,
      survey,
    });
    return { answers: [], responseId };
  },
  returns: v.object({
    answers: v.array(
      v.object({
        questionId: v.id("surveyQuestions"),
        value: answerValueValidator,
      })
    ),
    responseId: v.id("surveyResponses"),
  }),
});

export const answer = mutation({
  args: {
    questionId: v.id("surveyQuestions"),
    responseId: v.id("surveyResponses"),
    value: v.union(answerValueValidator, v.null()),
  },
  handler: async (ctx, args) => {
    await enforceLinkLimit(ctx, "surveyLinkAnswerPerResponse", args.responseId);
    const response = await loadChannelResponse(ctx, {
      channel: "link",
      responseId: args.responseId,
    });
    return await saveAnswer(ctx, response, args);
  },
  returns: v.union(v.id("surveyAnswers"), v.null()),
});

export const complete = mutation({
  args: { responseId: v.id("surveyResponses") },
  handler: async (ctx, args) => {
    await enforceLinkLimit(
      ctx,
      "surveyLinkCompletePerResponse",
      args.responseId
    );
    const response = await loadChannelResponse(ctx, {
      channel: "link",
      responseId: args.responseId,
    });
    return { endingId: await completeSurveyResponse(ctx, response) };
  },
  returns: v.object({ endingId: v.string() }),
});
