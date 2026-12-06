import type { AnswerValue } from "@reflet/survey-core";

/**
 * Widget configuration options
 */
export interface WidgetConfig {
  /** Feature toggles */
  features?: {
    voting?: boolean;
    comments?: boolean;
    roadmap?: boolean;
    changelog?: boolean;
    createFeedback?: boolean;
    /** Show in-app surveys automatically when their trigger fires. Defaults to true. */
    surveys?: boolean;
  };
  /** Widget locale */
  locale?: string;
  /** URL to redirect unauthenticated users for login */
  loginUrl?: string;
  /** Widget display mode */
  mode?: "floating" | "inline" | "portal";
  onClose?: () => void;
  /** Callbacks */
  onFeedbackCreated?: (feedback: { id: string; title: string }) => void;
  onOpen?: () => void;
  onVote?: (feedbackId: string, voted: boolean) => void;
  /** Position for floating widget */
  position?: "bottom-right" | "bottom-left";
  /** Primary brand color */
  primaryColor?: string;
  /** Board's public API key */
  publicKey: string;
  /** Survey callbacks */
  survey?: SurveyCallbacks;
  /** Target element ID for inline/portal mode */
  targetId?: string;
  /** Color theme */
  theme?: "light" | "dark" | "auto";
  /** User identification */
  user?: {
    id: string;
    email?: string;
    name?: string;
    avatar?: string;
  };
  /** Pre-signed user token (alternative to user object) */
  userToken?: string;
}

/**
 * Internal widget state
 */
export interface WidgetState {
  boardConfig: BoardConfig | null;
  changelog: Remote<ChangelogEntry[]> | null;
  create: CreateFormState;
  error: string | null;
  feedbackItems: FeedbackItem[];
  isLoading: boolean;
  isOpen: boolean;
  /** Confirmation shown above the list, e.g. after submitting feedback. */
  notice: string | null;
  roadmap: Remote<RoadmapLane[]> | null;
  selectedFeedback: FeedbackItem | null;
  selectedFeedbackComments: Comment[];
  view: "list" | "detail" | "create" | "roadmap" | "changelog";
}

export type Remote<T> =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; data: T };

export interface CreateFormState {
  description: string;
  error: string | null;
  hasScreenshot: boolean;
  isSubmitting: boolean;
  title: string;
}

export const EMPTY_CREATE_FORM: CreateFormState = {
  description: "",
  error: null,
  hasScreenshot: false,
  isSubmitting: false,
  title: "",
};

export interface RoadmapLane {
  color: string;
  id: string;
  items: Array<{ id: string; title: string; voteCount: number }>;
  name: string;
}

export interface ChangelogEntry {
  id: string;
  items: Array<{ id: string; title: string }>;
  publishedAt?: number;
  title: string;
  version?: string;
}

/**
 * Organization configuration from GET /api/v1/feedback
 */
export interface BoardConfig {
  /** True when a Pro organization turned off the "Powered by Reflet" badge. */
  hideBranding?: boolean;
  id: string;
  isPublic: boolean;
  logo?: string;
  name: string;
  primaryColor?: string;
  slug: string;
  statuses: Array<{
    id: string;
    name: string;
    color: string;
    order: number;
  }>;
}

/**
 * Feedback item from API
 */
export interface FeedbackItem {
  author: { name?: string; avatar?: string } | null;
  boardStatus: { id: string; name: string; color: string } | null;
  commentCount: number;
  createdAt: number;
  description: string;
  hasVoted: boolean;
  id: string;
  isPinned: boolean;
  status: string;
  tags: Array<{ id: string; name: string; color: string }>;
  title: string;
  voteCount: number;
}

/**
 * Comment from API
 */
export interface Comment {
  author: { name?: string; avatar?: string } | null;
  body: string;
  createdAt: number;
  id: string;
  isOfficial: boolean;
  replies: Array<{
    id: string;
    body: string;
    author: { name?: string; avatar?: string } | null;
    createdAt: number;
  }>;
}

/**
 * Callbacks for survey lifecycle events
 */
export interface SurveyCallbacks {
  onQuestionAnswer?: (data: {
    surveyId: string;
    questionId: string;
    value: AnswerValue;
  }) => void;
  onSurveyComplete?: (data: {
    surveyId: string;
    responseId: string;
    endingId: string;
  }) => void;
  onSurveyDismiss?: (data: {
    surveyId: string;
    responseId: string | null;
    answeredCount: number;
  }) => void;
  onSurveyStart?: (data: {
    surveyId: string;
    responseId: string;
    title: string;
  }) => void;
}
