"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { LockSimpleIcon, PaperPlaneRightIcon } from "@phosphor-icons/react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";

interface ComposerSendProps {
  canSend: boolean;
  isSending: boolean;
  label: string;
  mode: ComposerMode;
  sendOnEnter: boolean;
}

export function ComposerSend({
  canSend,
  isSending,
  label,
  mode,
  sendOnEnter,
}: ComposerSendProps) {
  const ModeIcon = mode === "note" ? LockSimpleIcon : PaperPlaneRightIcon;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-busy={isSending || undefined}
            aria-keyshortcuts="Meta+Enter Control+Enter"
            disabled={!canSend || isSending}
            focusableWhenDisabled
            size="md"
            type="submit"
            variant="solid"
          />
        }
      >
        {isSending ? (
          <Spinner className="size-4" label="" />
        ) : (
          <ModeIcon aria-hidden="true" />
        )}
        {label}
      </TooltipTrigger>
      <TooltipContent>
        {sendOnEnter ? "Enter" : "Cmd or Ctrl + Enter"}
      </TooltipContent>
    </Tooltip>
  );
}
