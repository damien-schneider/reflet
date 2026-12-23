import {
  hasStrings,
  isArrayOf,
  isRecord,
} from "@reflet/widget-core/api/client";
import type {
  Comment,
  CreatedIdea,
  Idea,
  IdeaPage,
  RoadmapLane,
  SimilarIdea,
  VoteResult,
} from "./types";

/**
 * They check the fields the widget needs to draw, so a changed or broken answer
 * fails at the boundary and shows as a failure to load.
 */

export const isIdea = (data: unknown): data is Idea =>
  hasStrings(data, ["id", "title", "status", "description"]) &&
  isRecord(data) &&
  typeof data.voteCount === "number" &&
  typeof data.commentCount === "number" &&
  typeof data.createdAt === "number";

export const isIdeaPage = (data: unknown): data is IdeaPage =>
  isRecord(data) &&
  isArrayOf(isIdea)(data.items) &&
  typeof data.hasMore === "boolean";

export const isSimilarIdeas = isArrayOf(
  (data: unknown): data is SimilarIdea =>
    hasStrings(data, ["_id", "title"]) &&
    isRecord(data) &&
    typeof data.voteCount === "number"
);

export const isComments = isArrayOf(
  (data: unknown): data is Comment =>
    hasStrings(data, ["id", "body"]) &&
    isRecord(data) &&
    Array.isArray(data.replies)
);

export const isCreatedIdea = (data: unknown): data is CreatedIdea =>
  hasStrings(data, ["feedbackId"]) &&
  isRecord(data) &&
  typeof data.isApproved === "boolean";

export const isVoteResult = (data: unknown): data is VoteResult =>
  isRecord(data) &&
  typeof data.voted === "boolean" &&
  typeof data.voteCount === "number";

const isRoadmapLane = (data: unknown): data is RoadmapLane =>
  hasStrings(data, ["id", "name"]) &&
  isRecord(data) &&
  isArrayOf((item: unknown): item is RoadmapLane["items"][number] =>
    hasStrings(item, ["id", "title"])
  )(data.items);

export const isRoadmap = (data: unknown): data is { lanes: RoadmapLane[] } =>
  isRecord(data) && isArrayOf(isRoadmapLane)(data.lanes);

export const isUploadUrl = (data: unknown): data is { uploadUrl: string } =>
  hasStrings(data, ["uploadUrl"]);

export const isStoredFile = (data: unknown): data is { storageId: string } =>
  hasStrings(data, ["storageId"]);
