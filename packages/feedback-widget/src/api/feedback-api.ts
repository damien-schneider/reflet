import type { ApiRequest } from "@reflet/widget-core/api/client";
import { parseResponse } from "@reflet/widget-core/api/client";
import type { Release } from "@reflet/widget-core/release/release";
import { isReleaseList } from "@reflet/widget-core/release/release";
import {
  isComments,
  isCreatedIdea,
  isIdea,
  isIdeaPage,
  isRoadmap,
  isSimilarIdeas,
  isStoredFile,
  isUploadUrl,
  isVoteResult,
} from "./guards";
import type {
  Comment,
  CreatedIdea,
  Idea,
  IdeaPage,
  IdeaSort,
  RoadmapLane,
  SimilarIdea,
  VoteResult,
} from "./types";

export const PAGE_SIZE = 20;
const RELEASES_SHOWN = 10;

interface IdeaQuery {
  offset: number;
  search: string;
  sort: IdeaSort;
}

interface NewIdea {
  context: Record<string, unknown>;
  description: string;
  title: string;
}

/** What the widget asks of a workspace's board. */
export class FeedbackApi {
  private readonly request: ApiRequest;

  constructor(request: ApiRequest) {
    this.request = request;
  }

  async listIdeas({ offset, search, sort }: IdeaQuery): Promise<IdeaPage> {
    const query = new URLSearchParams({
      limit: String(PAGE_SIZE),
      sortBy: sort,
      ...(offset > 0 ? { offset: String(offset) } : {}),
      ...(search ? { search } : {}),
    });
    return parseResponse(
      await this.request(`/api/v1/feedback/list?${query}`),
      isIdeaPage
    );
  }

  async getIdea(id: string): Promise<Idea> {
    return parseResponse(
      await this.request(`/api/v1/feedback/item?id=${encodeURIComponent(id)}`),
      isIdea
    );
  }

  async findSimilar(title: string): Promise<SimilarIdea[]> {
    return parseResponse(
      await this.request(
        `/api/v1/feedback/similar?title=${encodeURIComponent(title)}`
      ),
      isSimilarIdeas
    );
  }

  async getComments(ideaId: string): Promise<Comment[]> {
    return parseResponse(
      await this.request(
        `/api/v1/feedback/comments?feedbackId=${encodeURIComponent(ideaId)}`
      ),
      isComments
    );
  }

  async createIdea(idea: NewIdea): Promise<CreatedIdea> {
    return parseResponse(
      await this.request("/api/v1/feedback/create", {
        body: { ...idea, source: "widget" },
        method: "POST",
      }),
      isCreatedIdea
    );
  }

  /** Gives the vote, or takes it back. */
  async toggleVote(feedbackId: string): Promise<VoteResult> {
    return parseResponse(
      await this.request("/api/v1/feedback/vote", {
        body: { feedbackId },
        method: "POST",
      }),
      isVoteResult
    );
  }

  async addComment(feedbackId: string, body: string): Promise<void> {
    await this.request("/api/v1/feedback/comment", {
      body: { body, feedbackId },
      method: "POST",
    });
  }

  async getRoadmap(): Promise<RoadmapLane[]> {
    const { lanes } = parseResponse(
      await this.request("/api/v1/feedback/roadmap"),
      isRoadmap
    );
    return lanes;
  }

  async getReleases(): Promise<Release[]> {
    return parseResponse(
      await this.request(`/api/v1/feedback/changelog?limit=${RELEASES_SHOWN}`),
      isReleaseList
    );
  }

  async attachPicture(
    feedbackId: string,
    file: File,
    pageUrl: string
  ): Promise<void> {
    const { uploadUrl } = parseResponse(
      await this.request("/api/v1/feedback/screenshot/upload-url", {
        method: "POST",
      }),
      isUploadUrl
    );
    const upload = await fetch(uploadUrl, {
      body: file,
      headers: { "Content-Type": file.type },
      method: "POST",
    });
    if (!upload.ok) {
      throw new Error("The picture was not uploaded");
    }
    const { storageId } = parseResponse(await upload.json(), isStoredFile);
    await this.request("/api/v1/feedback/screenshot/save", {
      body: {
        feedbackId,
        filename: file.name,
        mimeType: file.type,
        pageUrl,
        size: file.size,
        storageId,
      },
      method: "POST",
    });
  }
}
