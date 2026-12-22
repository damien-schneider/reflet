import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SurveyTransport } from "@reflet/survey-core/client";
import { SurveyRejectedError } from "@reflet/survey-core/client";
import type { ReactMutation } from "convex/react";
import { ConvexError } from "convex/values";
import type { OpenLink } from "@/features/surveys/lib/respond/link-types";

export interface LinkMutations {
  completeResponse: ReactMutation<typeof api.surveys.link.complete>;
  saveAnswer: ReactMutation<typeof api.surveys.link.answer>;
  startResponse: ReactMutation<typeof api.surveys.link.start>;
}

/** Server refusals (the survey closed, the answer doesn't fit) reach the respondent as written. */
const withServerReason = async <T>(call: () => Promise<T>): Promise<T> => {
  try {
    return await call();
  } catch (error) {
    if (error instanceof ConvexError && typeof error.data === "string") {
      throw new SurveyRejectedError(error.data);
    }
    throw error;
  }
};

/** Sends one respondent's answers through the public link endpoints. */
export const createLinkTransport = (
  mutations: LinkMutations,
  survey: OpenLink["survey"],
  respondentId: string
): SurveyTransport => {
  let responseId: Id<"surveyResponses"> | null = null;
  const currentResponseId = () => {
    if (!responseId) {
      throw new Error("The survey response hasn’t started yet.");
    }
    return responseId;
  };
  return {
    answer: async ({ questionId, value }) => {
      const question = survey.questions.find(({ _id }) => _id === questionId);
      if (!question) {
        throw new Error("This question isn’t part of the survey.");
      }
      await withServerReason(() =>
        mutations.saveAnswer({
          questionId: question._id,
          responseId: currentResponseId(),
          value,
        })
      );
    },
    complete: () =>
      withServerReason(() =>
        mutations.completeResponse({ responseId: currentResponseId() })
      ),
    dismiss: () => Promise.resolve(),
    start: async () => {
      responseId = await withServerReason(() =>
        mutations.startResponse({ respondentId, surveyId: survey._id })
      );
      return { responseId };
    },
  };
};
