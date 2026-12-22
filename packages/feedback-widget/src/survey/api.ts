import type { AnswerValue, PublicSurvey } from "@reflet/survey-core";
import type { ApiRequest } from "@reflet/widget-core/api/client";
import {
  hasStrings,
  isArrayOf,
  isRecord,
  parseResponse,
} from "@reflet/widget-core/api/client";
import { eligibleSurveysPath } from "../survey-loader";

const isPublicSurvey = (data: unknown): data is PublicSurvey =>
  hasStrings(data, ["_id", "title"]) &&
  isRecord(data) &&
  Array.isArray(data.questions);

const isEligibleSurveys = (
  data: unknown
): data is { surveys: PublicSurvey[] } =>
  isRecord(data) && isArrayOf(isPublicSurvey)(data.surveys);

const isActiveSurvey = (data: unknown): data is PublicSurvey | null =>
  data === null || isPublicSurvey(data);

const isStartedResponse = (data: unknown): data is { responseId: string } =>
  hasStrings(data, ["responseId"]);

/** The surveys in an answer of the API; none when the answer makes no sense. */
export const readSurveys = (answer: unknown): PublicSurvey[] =>
  isEligibleSurveys(answer) ? answer.surveys : [];

interface StartedSurvey {
  pageUrl?: string;
  respondentId: string;
  surveyId: string;
  userAgent?: string;
}

interface SurveyAnswer {
  questionId: string;
  responseId: string;
  value: AnswerValue | null;
}

/** What the widget asks about surveys, and what it reports back. */
export class SurveyApi {
  private readonly request: ApiRequest;

  constructor(request: ApiRequest) {
    this.request = request;
  }

  async getEligible(respondentId: string): Promise<PublicSurvey[]> {
    return readSurveys(
      await this.request(eligibleSurveysPath(respondentId)).catch(() => null)
    );
  }

  async getActive(params: {
    respondentId: string;
    surveyId: string;
  }): Promise<PublicSurvey | null> {
    return parseResponse(
      await this.request(
        `/api/v1/surveys/active?${new URLSearchParams(params)}`
      ),
      isActiveSurvey
    );
  }

  async start(survey: StartedSurvey): Promise<{ responseId: string }> {
    return parseResponse(
      await this.report("start", { ...survey }),
      isStartedResponse
    );
  }

  async answer(answer: SurveyAnswer): Promise<void> {
    await this.report("answer", { ...answer });
  }

  async complete(responseId: string): Promise<void> {
    await this.report("complete", { responseId });
  }

  async dismiss(responseId: string): Promise<void> {
    await this.report("dismiss", { responseId });
  }

  private report(
    step: "answer" | "complete" | "dismiss" | "start",
    body: Record<string, unknown>
  ): Promise<unknown> {
    return this.request(`/api/v1/surveys/respond/${step}`, {
      body,
      method: "POST",
    });
  }
}
