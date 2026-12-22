import type { ReactNode, RefObject } from "react";
import type { TeamToolsBridge } from "../sessions/team/team-tools-bridge";
import type { ElementSelection, FeedbackContext, RefletUser } from "../types";

export const SDK_VERSION = "0.8.2";
export const DEFAULT_WIDGET_OFFSET = 20;

const ANNOTATION_TOOLS = [
  "pen",
  "arrow",
  "rectangle",
  "text",
  "spotlight",
  "highlight",
  "blur",
] as const;

export type AnnotationTool = (typeof ANNOTATION_TOOLS)[number];

export interface Point {
  x: number;
  y: number;
}

export interface Annotation {
  color: string;
  end: Point;
  id: string;
  // Image pixels; pen only.
  points?: Point[];
  start: Point;
  text?: string;
  tool: AnnotationTool;
}

export interface CapturedImage {
  blob: Blob;
  height: number;
  mimeType: string;
  // Caller revokes after capture is dropped.
  objectUrl: string;
  width: number;
}

export interface ScreenshotDraft {
  annotations: Annotation[];
  context: FeedbackContext;
  id: string;
  image: CapturedImage;
  selectedNode?: Element;
  selection?: ElementSelection;
  source: "automatic" | "manual";
}

export interface FeedbackWidgetLabels {
  annotateHint: string;
  attachElement: string;
  attachmentUploadFailed: string;
  attachScreenshot: string;
  back: string;
  cancel: string;
  captureFailed: string;
  capturing: string;
  clearAnnotations: string;
  close: string;
  closeAnyway: string;
  contactLine: string;
  contactTeam: string;
  descriptionPlaceholder: string;
  discard: string;
  dismissForDays: string;
  done: string;
  drawTitle: string;
  elementCount: string;
  elementNote: string;
  elementNotePlaceholder: string;
  elementsCount: string;
  emailInvalid: string;
  emailLabel: string;
  emailPlaceholder: string;
  emailPromptBody: string;
  emailPromptTitle: string;
  errorGeneric: string;
  errorTitleRequired: string;
  hideHint: string;
  markDrawn: string;
  marksDrawn: string;
  minimize: string;
  moreOptions: string;
  moveFeedback: string;
  noContactLine: string;
  notUploaded: string;
  offline: string;
  openScreenshot: string;
  pickAnother: string;
  pickElement: string;
  pickElementHint: string;
  pointedAt: string;
  recapture: string;
  removeScreenshot: string;
  resume: string;
  retakeHint: string;
  retryAttachments: string;
  screenshot: string;
  screenshotCount: string;
  screenshotsCount: string;
  sending: string;
  sendWithoutEmail: string;
  signInBody: string;
  signInTitle: string;
  submit: string;
  successMessage: string;
  successTitle: string;
  title: string;
  titlePlaceholder: string;
  trigger: string;
  undo: string;
}

export const DEFAULT_WIDGET_LABELS: FeedbackWidgetLabels = {
  annotateHint: "Draw on the screenshot to point at the problem.",
  attachElement: "Attach this element",
  attachmentUploadFailed:
    "Your feedback was saved, but some screenshots are still pending. Retry to attach them.",
  attachScreenshot: "Attach a screenshot",
  back: "Back",
  cancel: "Cancel",
  captureFailed: "Screenshot unavailable. Try again or send without it.",
  capturing: "Taking screenshot…",
  clearAnnotations: "Clear drawing",
  close: "Close",
  closeAnyway: "Close anyway",
  contactLine: "{name} can write to {email}",
  contactTeam: "The team",
  descriptionPlaceholder: "What would you like to share?",
  discard: "Discard feedback",
  dismissForDays: "Hide for {days} days",
  done: "Done",
  drawTitle: "Draw on it",
  elementCount: "{count} element",
  elementNote: "Comment on the picked element",
  elementNotePlaceholder: "What is wrong with this?",
  elementsCount: "{count} elements",
  emailInvalid: "Enter a valid email address.",
  emailLabel: "Email",
  emailPlaceholder: "you@company.com",
  emailPromptBody: "We only use it to follow up on this report.",
  emailPromptTitle: "Add your email?",
  errorGeneric:
    "Your feedback did not go through. What you wrote is still here, so you can try again.",
  errorTitleRequired: "Tell us a bit about it first.",
  hideHint: "Drag over anything private to hide it.",
  markDrawn: "{count} mark drawn",
  marksDrawn: "{count} marks drawn",
  minimize: "Minimize feedback",
  moreOptions: "More options",
  moveFeedback: "Move feedback",
  noContactLine: "Sent without an email, so nobody can reply",
  notUploaded: "Not uploaded yet",
  offline:
    "You’re offline. Your report is still here: send it when you’re back online.",
  openScreenshot: "Open screenshot",
  pickAnother: "Pick another",
  pickElement: "Point at an element",
  pickElementHint: "Pick the element you are talking about",
  pointedAt: "Pointed at {element}",
  recapture: "Retake",
  removeScreenshot: "Remove",
  resume: "Resume feedback",
  retakeHint: "Screenshot of this page",
  retryAttachments: "Retry attachments",
  screenshot: "Screenshot",
  screenshotCount: "{count} screenshot",
  screenshotsCount: "{count} screenshots",
  sending: "Sending…",
  sendWithoutEmail: "Send without email",
  signInBody: "The team only takes feedback from people who are signed in.",
  signInTitle: "Sign in to send feedback",
  submit: "Send feedback",
  successMessage: "Thanks for taking the time.",
  successTitle: "Feedback sent",
  title: "Send feedback",
  titlePlaceholder: "Short summary",
  trigger: "Feedback",
  undo: "Undo",
};

export interface FeedbackTriggerProps {
  onClick: () => void;
  ref: RefObject<HTMLButtonElement | null>;
}

export interface RefletFeedbackProps {
  /** Hosts the team sign-in page. Defaults to https://www.reflet.app. */
  appUrl?: string;
  baseUrl?: string;
  captureConsole?: boolean;
  captureOnOpen?: boolean;
  devtools?: boolean;
  dismissForDays?: number;
  enabled?: boolean;
  hotkey?: string | null;
  labels?: Partial<FeedbackWidgetLabels>;
  metadata?: Record<string, string>;
  offset?: number;
  onClose?: () => void;
  onDismiss?: (result: { until: number }) => void;
  onOpen?: () => void;
  onSubmit?: (result: { feedbackId: string }) => void;
  position?: "bottom-left" | "bottom-right" | "top-left" | "top-right";
  primaryColor?: string;
  publicKey?: string;
  renderTrigger?: (props: FeedbackTriggerProps) => ReactNode;
  /**
   * Shown once activated by the `reflet-team` URL parameter or a stored sign-in. Defaults to true.
   * A desktop app passes a bridge from `createTeamToolsHost` instead: team tools then show at once and sign in through the system browser.
   */
  teamTools?: boolean | TeamToolsBridge;
  theme?: "auto" | "dark" | "light";
  user?: RefletUser;
  userToken?: string;
}

export type WidgetStep =
  "annotate" | "compose" | "email" | "picking" | "success";
