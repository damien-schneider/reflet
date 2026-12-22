import type { CreateFeedbackResponse, RefletUser } from "./types";

export interface FeedbackDialogLabels {
  cancel?: string;
  close?: string;
  descriptionPlaceholder?: string;
  /** Why you ask for the address. Shown under the email field. */
  emailHint?: string;
  emailLabel?: string;
  emailPlaceholder?: string;
  required?: string;
  submit?: string;
  successMessage?: string;
  successTitle?: string;
  title?: string;
  titlePlaceholder?: string;
}

export interface FeedbackDialogProps {
  /** API base URL override */
  baseUrl?: string;
  /** Custom labels / i18n */
  labels?: FeedbackDialogLabels;
  /** Called when the dialog has closed. After sending, that is when the person closes the confirmation. */
  onClose?: () => void;
  /** Called when dialog opens */
  onOpen?: () => void;
  /** Callback when open state changes */
  onOpenChange: (open: boolean) => void;
  /** Called after successful submission */
  onSubmit?: (result: CreateFeedbackResponse) => void;
  /** Whether the dialog is open */
  open: boolean;
  /** Primary brand color (CSS value) */
  primaryColor?: string;
  /** Public API key (falls back to RefletProvider context) */
  publicKey?: string;
  /** Color theme */
  theme?: "light" | "dark" | "auto";
  /** User identification (falls back to RefletProvider context) */
  user?: RefletUser;
  /** Pre-signed user token */
  userToken?: string;
}

export const DEFAULT_LABELS: Required<FeedbackDialogLabels> = {
  cancel: "Cancel",
  close: "Close",
  descriptionPlaceholder: "Details, if they help",
  emailHint: "Only used to follow up on this.",
  emailLabel: "Email",
  emailPlaceholder: "you@company.com",
  required: "Write a title first.",
  submit: "Send feedback",
  successMessage: "Thanks for taking the time.",
  successTitle: "Feedback sent",
  title: "Send feedback",
  titlePlaceholder: "What’s on your mind?",
};
