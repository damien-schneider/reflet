import type { PublicSurvey } from "@reflet/survey-core";
import type {
  BoardConfig,
  ChangelogEntry,
  Comment,
  FeedbackItem,
  RoadmapLane,
} from "./types";

/**
 * Response guards for the public REST API. They check the fields the widget relies on to
 * render, so a changed or broken response fails loudly at the boundary instead of deep in
 * a template.
 */

type Guard<T> = (data: unknown) => data is T;

const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === "object" && data !== null && !Array.isArray(data);

const hasStrings = (data: unknown, keys: string[]): boolean =>
  isRecord(data) && keys.every((key) => typeof data[key] === "string");

const isArrayOf =
  <T>(guard: Guard<T>) =>
  (data: unknown): data is T[] =>
    Array.isArray(data) && data.every(guard);

export class UnexpectedResponseError extends Error {
  override readonly name = "UnexpectedResponseError";
}

export function parseResponse<T>(data: unknown, guard: Guard<T>): T {
  if (!guard(data)) {
    throw new UnexpectedResponseError("Unexpected response from Reflet");
  }
  return data;
}

export const isErrorResponse = (data: unknown): data is { error: string } =>
  hasStrings(data, ["error"]);

export const isBoardConfig = (data: unknown): data is BoardConfig =>
  hasStrings(data, ["id", "name", "slug"]) &&
  isRecord(data) &&
  Array.isArray(data.statuses);

const isFeedbackItem = (data: unknown): data is FeedbackItem =>
  hasStrings(data, ["id", "title"]) &&
  isRecord(data) &&
  typeof data.voteCount === "number" &&
  Array.isArray(data.tags);

export const isFeedbackPage = (
  data: unknown
): data is { hasMore: boolean; items: FeedbackItem[]; total: number } =>
  isRecord(data) &&
  isArrayOf(isFeedbackItem)(data.items) &&
  typeof data.total === "number" &&
  typeof data.hasMore === "boolean";

export const isComments = isArrayOf(
  (data: unknown): data is Comment =>
    hasStrings(data, ["id", "body"]) &&
    isRecord(data) &&
    Array.isArray(data.replies)
);

export const isCreatedFeedback = (
  data: unknown
): data is { feedbackId: string; isApproved: boolean } =>
  hasStrings(data, ["feedbackId"]) &&
  isRecord(data) &&
  typeof data.isApproved === "boolean";

export const isVoteResult = (
  data: unknown
): data is { voteCount: number; voted: boolean } =>
  isRecord(data) &&
  typeof data.voted === "boolean" &&
  typeof data.voteCount === "number";

const isRoadmapLane = (data: unknown): data is RoadmapLane =>
  hasStrings(data, ["id", "name", "color"]) &&
  isRecord(data) &&
  isArrayOf((item: unknown): item is RoadmapLane["items"][number] =>
    hasStrings(item, ["id", "title"])
  )(data.items);

export const isRoadmap = (data: unknown): data is { lanes: RoadmapLane[] } =>
  isRecord(data) && isArrayOf(isRoadmapLane)(data.lanes);

export const isChangelog = isArrayOf(
  (data: unknown): data is ChangelogEntry =>
    hasStrings(data, ["id", "title"]) &&
    isRecord(data) &&
    Array.isArray(data.items)
);

export const isUploadUrl = (data: unknown): data is { uploadUrl: string } =>
  hasStrings(data, ["uploadUrl"]);

export const isStoredFile = (data: unknown): data is { storageId: string } =>
  hasStrings(data, ["storageId"]);

const isPublicSurvey = (data: unknown): data is PublicSurvey =>
  hasStrings(data, ["_id", "title"]) &&
  isRecord(data) &&
  Array.isArray(data.questions);

export const isEligibleSurveys = (
  data: unknown
): data is { surveys: PublicSurvey[] } =>
  isRecord(data) && isArrayOf(isPublicSurvey)(data.surveys);

export const isActiveSurvey = (data: unknown): data is PublicSurvey | null =>
  data === null || isPublicSurvey(data);

export const isStartedResponse = (
  data: unknown
): data is { responseId: string } => hasStrings(data, ["responseId"]);
