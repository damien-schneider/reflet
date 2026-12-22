"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import type { ButtonSize, ButtonVariant } from "@ctrl-ui/react/ui/button";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Check, Copy, WarningCircle } from "@phosphor-icons/react";
import type { CopyState } from "@/hooks/use-copy-feedback";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";

interface CopyButtonProps {
  /** Action label for the idle state, e.g. "Copy invitation link". */
  label: string;
  size?: ButtonSize;
  /** Shown next to the icon, e.g. "Copy". Without it the label is a tooltip. */
  text?: string;
  value: string;
  variant?: ButtonVariant;
}

const STATUS_TEXT: Record<CopyState, string> = {
  copied: "Copied to clipboard",
  failed: "Couldn’t copy. Select the text and copy it manually.",
  idle: "",
};

const ICON_ENTER_CLASS =
  "animate-in fade-in zoom-in-75 duration-150 motion-reduce:animate-none";

function CopyIcon({
  isTinted,
  state,
}: {
  isTinted: boolean;
  state: CopyState;
}) {
  if (state === "copied") {
    return (
      <Check
        aria-hidden
        className={cn(ICON_ENTER_CLASS, isTinted && "text-success-text")}
        weight="bold"
      />
    );
  }
  if (state === "failed") {
    return (
      <WarningCircle
        aria-hidden
        className={cn(ICON_ENTER_CLASS, isTinted && "text-destructive-text")}
      />
    );
  }
  return <Copy aria-hidden />;
}

/** Every state is laid out at once, so the button never changes width. */
function CopyText({ state, text }: { state: CopyState; text: string }) {
  const labels: Record<CopyState, string> = {
    copied: "Copied",
    failed: "Couldn’t copy",
    idle: text,
  };
  const shown = labels[state];

  return (
    <span className="grid justify-items-center">
      {[labels.idle, labels.copied].map((label) => (
        <span
          aria-hidden="true"
          className="invisible col-start-1 row-start-1"
          key={label}
        >
          {label}
        </span>
      ))}
      <span className="col-start-1 row-start-1">{shown}</span>
    </span>
  );
}

function CopyButton({
  label,
  size = "sm",
  text,
  value,
  variant = "ghost",
}: CopyButtonProps) {
  const { copy, state } = useCopyFeedback();
  const actionLabel = state === "idle" ? label : STATUS_TEXT[state];

  const handleCopy = async () => {
    try {
      await copy(value);
    } catch {
      // The hook already switched to the "failed" state, which the icon, label and status announce.
    }
  };

  const button = (
    <Button
      aria-label={actionLabel}
      iconOnly={text === undefined}
      onClick={handleCopy}
      size={size}
      type="button"
      variant={variant}
    >
      <CopyIcon isTinted={variant !== "solid"} state={state} />
      {text === undefined ? null : <CopyText state={state} text={text} />}
    </Button>
  );

  return (
    <>
      {text === undefined ? (
        <Tooltip>
          <TooltipTrigger render={button} />
          <TooltipContent>{actionLabel}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
      <span className="sr-only" role="status">
        {STATUS_TEXT[state]}
      </span>
    </>
  );
}

export { CopyButton };
