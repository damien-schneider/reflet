import type { SurveyTransport } from "@reflet/survey-core/client";
import { SurveyRejectedError } from "@reflet/survey-core/client";
import type { Reflet } from "../client";
import { RefletNotFoundError, RefletValidationError } from "../types";

/** The API's 400/404 messages explain why it refused (the survey closed, the answer doesn't fit); respondents see them as written. */
const withServerReason = async <T>(call: () => Promise<T>): Promise<T> => {
  try {
    return await call();
  } catch (error) {
    if (
      error instanceof RefletValidationError ||
      error instanceof RefletNotFoundError
    ) {
      throw new SurveyRejectedError(error.message);
    }
    throw error;
  }
};

/** Runs a survey session against the Reflet REST API with this client's key and user. */
export const createRefletSurveyTransport = (
  client: Reflet,
  options: { pageUrl?: string } = {}
): SurveyTransport => ({
  answer: (input) => withServerReason(() => client.submitSurveyAnswer(input)),
  complete: ({ responseId }) =>
    withServerReason(() => client.completeSurveyResponse(responseId)),
  dismiss: ({ responseId }) => client.dismissSurveyResponse(responseId),
  start: ({ surveyId }) =>
    withServerReason(() =>
      client.startSurveyResponse({ pageUrl: options.pageUrl, surveyId })
    ),
});
