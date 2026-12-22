import type { AnswerValue } from "@reflet/survey-core";
import type { WidgetUser } from "@reflet/widget-core/api/user-token";
import type { WidgetSettings } from "@reflet/widget-core/api/widget-config";
import { DEFAULT_WIDGET_SETTINGS } from "@reflet/widget-core/api/widget-config";
import type { WidgetTheme } from "@reflet/widget-core/theme/theme-css";

/** What happens to a survey, told to the page. */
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

interface WidgetFeatures {
  /** Release notes, under "What’s new". Without it, the workspace settings decide. */
  changelog?: boolean;
  comments?: boolean;
  createFeedback?: boolean;
  /** Without it, the workspace settings decide. */
  roadmap?: boolean;
  /** Show in-app surveys when their trigger fires. Defaults to true. */
  surveys?: boolean;
  voting?: boolean;
}

/** What a page can say in `window.Reflet`. It wins over the workspace settings. */
export interface WidgetConfig {
  features?: WidgetFeatures;
  locale?: string;
  /** Where people sign in on your site. `{url}` becomes the page they come back to. */
  loginUrl?: string;
  /**
   * `floating` puts a button on the page. `inline` lives inside `targetId`.
   * `portal` shows no button: open it from your code.
   */
  mode?: "floating" | "inline" | "portal";
  onClose?: () => void;
  onFeedbackCreated?: (feedback: { id: string; title: string }) => void;
  onOpen?: () => void;
  onVote?: (feedbackId: string, voted: boolean) => void;
  position?: "bottom-right" | "bottom-left";
  /** A hex color for the buttons. Defaults to the color of the workspace. */
  primaryColor?: string;
  publicKey: string;
  survey?: SurveyCallbacks;
  /** The id of the element `inline` lives in. */
  targetId?: string;
  /** Defaults to light. `auto` follows the visitor's system. */
  theme?: WidgetTheme;
  user?: WidgetUser;
  /** Made by your server. Votes and comments need it. */
  userToken?: string;
}

/** The page's config and the workspace settings, resolved into one answer for each question. */
export interface WidgetOptions {
  allowScreenshots: boolean;
  canComment: boolean;
  canCreate: boolean;
  canVote: boolean;
  /** Voting and commenting need an identity a server signed. */
  isSignedIn: boolean;
  launcher: WidgetSettings["launcher"];
  launcherLabel: string;
  mustSignInToPost: boolean;
  position: WidgetSettings["position"];
  showReleaseNotes: boolean;
  showRoadmap: boolean;
}

const DEFAULT_LABEL = "Feedback";

export const resolveOptions = (
  config: WidgetConfig,
  settings: WidgetSettings = DEFAULT_WIDGET_SETTINGS
): WidgetOptions => {
  const { features = {} } = config;
  const isSignedIn = Boolean(config.userToken);
  const isFloating = (config.mode ?? "floating") === "floating";
  return {
    allowScreenshots: settings.allowScreenshots,
    canComment: features.comments ?? true,
    canCreate: features.createFeedback ?? true,
    canVote: features.voting ?? true,
    isSignedIn,
    launcher: isFloating && settings.enabled ? settings.launcher : "hidden",
    launcherLabel: settings.label ?? DEFAULT_LABEL,
    mustSignInToPost: settings.whoCanPost === "signed" && !isSignedIn,
    position: config.position ?? settings.position,
    showReleaseNotes: features.changelog ?? settings.showReleaseNotes,
    showRoadmap: features.roadmap ?? settings.showRoadmap,
  };
};
