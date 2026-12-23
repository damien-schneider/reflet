import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SavedAnswer, SurveyTransport } from "@reflet/survey-core/client";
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

interface LinkRun {
  respondentId: string;
  survey: OpenLink["survey"];
  /** What this browser remembers of the answer that is still being written. */
  unsent: { forget: () => void; read: () => SavedAnswer | undefined };
}

/** Sends one respondent's answers through the public link endpoints. */
export const createLinkTransport = (
  mutations: LinkMutations,
  { respondentId, survey, unsent }: LinkRun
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
      unsent.forget();
    },
    complete: () =>
      withServerReason(() =>
        mutations.completeResponse({ responseId: currentResponseId() })
      ),
    dismiss: () => Promise.resolve(),
    start: async () => {
      const started = await withServerReason(() =>
        mutations.startResponse({ respondentId, surveyId: survey._id })
      );
      ({ responseId } = started);
      return { ...started, unsent: unsent.read() };
    },
  };
};
