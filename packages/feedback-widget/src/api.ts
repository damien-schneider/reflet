import type { AnswerValue, PublicSurvey } from "@reflet/survey-core";
import {
  isActiveSurvey,
  isBoardConfig,
  isChangelog,
  isComments,
  isCreatedFeedback,
  isEligibleSurveys,
  isErrorResponse,
  isFeedbackPage,
  isRoadmap,
  isStartedResponse,
  isStoredFile,
  isUploadUrl,
  isVoteResult,
  parseResponse,
} from "./api-guards";
import type {
  BoardConfig,
  ChangelogEntry,
  Comment,
  FeedbackItem,
  RoadmapLane,
} from "./types";

declare const __API_URL__: string;

/** A request the API refused; `status` tells a rejected input (4xx) from an outage (5xx). */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

class FeedbackApi {
  private readonly publicKey: string;
  private userToken: string | null = null;

  constructor(publicKey: string) {
    this.publicKey = publicKey;
  }

  setUserToken(token: string | null): void {
    this.userToken = token;
  }

  private async request(
    method: string,
    path: string,
    body?: unknown
  ): Promise<unknown> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.publicKey}`,
      "Content-Type": "application/json",
    };

    if (this.userToken) {
      headers["X-User-Token"] = this.userToken;
    }

    const response = await fetch(`${__API_URL__}${path}`, {
      body: body ? JSON.stringify(body) : undefined,
      headers,
      method,
    });

    const data: unknown = await response.json();

    if (!response.ok) {
      const message = isErrorResponse(data) ? data.error : "Request failed";
      throw new ApiError(message, response.status);
    }

    return data;
  }

  async getConfig(): Promise<BoardConfig> {
    return parseResponse(
      await this.request("GET", "/api/v1/feedback"),
      isBoardConfig
    );
  }

  async listFeedback(params?: {
    status?: string;
    sortBy?: string;
    limit?: number;
  }): Promise<{ items: FeedbackItem[]; total: number; hasMore: boolean }> {
    const searchParams = new URLSearchParams();
    if (params?.status) {
      searchParams.set("status", params.status);
    }
    if (params?.sortBy) {
      searchParams.set("sortBy", params.sortBy);
    }
    if (params?.limit) {
      searchParams.set("limit", String(params.limit));
    }

    const query = searchParams.toString();
    return parseResponse(
      await this.request(
        "GET",
        `/api/v1/feedback/list${query ? `?${query}` : ""}`
      ),
      isFeedbackPage
    );
  }

  async getComments(feedbackId: string): Promise<Comment[]> {
    return parseResponse(
      await this.request(
        "GET",
        `/api/v1/feedback/comments?feedbackId=${encodeURIComponent(feedbackId)}`
      ),
      isComments
    );
  }

  async createFeedback(data: {
    title: string;
    description: string;
  }): Promise<{ feedbackId: string; isApproved: boolean }> {
    return parseResponse(
      await this.request("POST", "/api/v1/feedback/create", {
        ...data,
        source: "widget",
      }),
      isCreatedFeedback
    );
  }

  async vote(
    feedbackId: string
  ): Promise<{ voted: boolean; voteCount: number }> {
    return parseResponse(
      await this.request("POST", "/api/v1/feedback/vote", { feedbackId }),
      isVoteResult
    );
  }

  async addComment(feedbackId: string, body: string): Promise<void> {
    await this.request("POST", "/api/v1/feedback/comment", {
      body,
      feedbackId,
    });
  }

  async getRoadmap(): Promise<{ lanes: RoadmapLane[] }> {
    return parseResponse(
      await this.request("GET", "/api/v1/feedback/roadmap"),
      isRoadmap
    );
  }

  async getChangelog(): Promise<ChangelogEntry[]> {
    return parseResponse(
      await this.request("GET", "/api/v1/feedback/changelog"),
      isChangelog
    );
  }

  async uploadScreenshot(file: Blob): Promise<string> {
    const { uploadUrl } = parseResponse(
      await this.request("POST", "/api/v1/feedback/screenshot/upload-url"),
      isUploadUrl
    );

    const uploadResponse = await fetch(uploadUrl, {
      body: file,
      headers: { "Content-Type": file.type },
      method: "POST",
    });

    if (!uploadResponse.ok) {
      throw new Error("Failed to upload screenshot");
    }

    const { storageId } = parseResponse(
      await uploadResponse.json(),
      isStoredFile
    );
    return storageId;
  }

  async saveScreenshot(params: {
    feedbackId: string;
    storageId: string;
    filename?: string;
    mimeType?: string;
    size?: number;
    width?: number;
    height?: number;
    pageUrl?: string;
  }): Promise<void> {
    await this.request("POST", "/api/v1/feedback/screenshot/save", {
      feedbackId: params.feedbackId,
      filename: params.filename ?? "screenshot.png",
      height: params.height,
      mimeType: params.mimeType ?? "image/png",
      pageUrl: params.pageUrl,
      size: params.size ?? 0,
      storageId: params.storageId,
      width: params.width,
    });
  }

  async getEligibleSurveys(respondentId: string): Promise<PublicSurvey[]> {
    const { surveys } = parseResponse(
      await this.request(
        "GET",
        `/api/v1/surveys/eligible?respondentId=${encodeURIComponent(respondentId)}`
      ),
      isEligibleSurveys
    );
    return surveys;
  }

  async getActiveSurvey(params: {
    respondentId: string;
    surveyId: string;
  }): Promise<PublicSurvey | null> {
    const searchParams = new URLSearchParams(params);
    return parseResponse(
      await this.request("GET", `/api/v1/surveys/active?${searchParams}`),
      isActiveSurvey
    );
  }

  async startSurveyResponse(params: {
    pageUrl?: string;
    respondentId: string;
    surveyId: string;
    userAgent?: string;
  }): Promise<{ responseId: string }> {
    return parseResponse(
      await this.request("POST", "/api/v1/surveys/respond/start", params),
      isStartedResponse
    );
  }

  async answerSurveyQuestion(params: {
    questionId: string;
    responseId: string;
    value: AnswerValue | null;
  }): Promise<void> {
    await this.request("POST", "/api/v1/surveys/respond/answer", params);
  }

  async completeSurveyResponse(responseId: string): Promise<void> {
    await this.request("POST", "/api/v1/surveys/respond/complete", {
      responseId,
    });
  }

  async dismissSurveyResponse(responseId: string): Promise<void> {
    await this.request("POST", "/api/v1/surveys/respond/dismiss", {
      responseId,
    });
  }
}

export function createApi(publicKey: string): FeedbackApi {
  return new FeedbackApi(publicKey);
}

export type { FeedbackApi };
