import { accentStyle } from "@reflet/widget-core/theme/accent-style";
import type { MouseEvent, MouseEventHandler, ReactNode } from "react";
import { cloneElement, isValidElement, useState } from "react";
import { LightbulbIcon } from "./feedback/ui/icons";
import type { FeedbackDialogLabels } from "./react-feedback-dialog";
import { FeedbackDialog } from "./react-feedback-dialog";
import { injectTriggerStyles } from "./react-feedback-styles";
import type { CreateFeedbackResponse, RefletUser } from "./types";

export interface FeedbackButtonProps {
  /**
   * Render as child element instead of the default button.
   * When true, the first child element receives the onClick handler.
   */
  asChild?: boolean;
  /** API base URL override */
  baseUrl?: string;
  /** Custom trigger content or element (used with asChild) */
  children?: ReactNode;
  /** Custom CSS class for the default trigger button */
  className?: string;
  /** Custom labels / i18n */
  labels?: FeedbackDialogLabels & { trigger?: string };
  /** Called when the dialog has closed. After sending, that is when the person closes the confirmation. */
  onClose?: () => void;
  /** Called when dialog opens */
  onOpen?: () => void;
  /** Called after successful submission */
  onSubmit?: (result: CreateFeedbackResponse) => void;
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

export function FeedbackButton({
  publicKey,
  baseUrl,
  user,
  userToken,
  theme = "auto",
  primaryColor,
  labels,
  onSubmit,
  onOpen,
  onClose,
  className,
  asChild = false,
  children,
}: FeedbackButtonProps) {
  const [open, setOpen] = useState(false);

  // Inject styles so the trigger button is styled
  useState(() => {
    injectTriggerStyles();
  });

  let trigger: ReactNode;

  if (asChild && isValidElement<{ onClick?: MouseEventHandler }>(children)) {
    trigger = cloneElement(children, {
      onClick: (event: MouseEvent) => {
        children.props.onClick?.(event);
        setOpen(true);
      },
    });
  } else {
    const triggerLabel = labels?.trigger ?? "Feedback";
    trigger = (
      <div data-reflet-feedback="" data-theme={theme}>
        <button
          aria-label={triggerLabel}
          className={className ?? "reflet-trigger"}
          onClick={() => setOpen(true)}
          style={accentStyle(theme, primaryColor)}
          type="button"
        >
          <LightbulbIcon />
          {triggerLabel}
        </button>
      </div>
    );
  }

  return (
    <>
      {trigger}
      <FeedbackDialog
        baseUrl={baseUrl}
        labels={labels}
        onClose={onClose}
        onOpen={onOpen}
        onOpenChange={setOpen}
        onSubmit={onSubmit}
        open={open}
        primaryColor={primaryColor}
        publicKey={publicKey}
        theme={theme}
        user={user}
        userToken={userToken}
      />
    </>
  );
}
