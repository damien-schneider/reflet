"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId, useState } from "react";
import { CopyButton } from "@/components/copy-button";

/** A prompt that fits the preview has nothing left to show. */
const PREVIEW_CHARS = 240;
const PREVIEW_LINES = 4;

function isLongerThanPreview(prompt: string) {
  return (
    prompt.length > PREVIEW_CHARS || prompt.split("\n").length > PREVIEW_LINES
  );
}

interface CopyPromptProps {
  /** Layout only. */
  className?: string;
  hint?: string;
  prompt: string;
  title?: string;
}

/**
 * A prompt for a coding agent. The preview shows the first lines, enough to
 * trust it, and opens to the whole text.
 */
export function CopyPrompt({
  className,
  hint = "Paste it into Claude Code, Cursor or similar",
  prompt,
  title = "For your coding agent",
}: CopyPromptProps) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();
  const isLong = isLongerThanPreview(prompt);

  return (
    <div className={cn("bg-well flex flex-col rounded-xl", className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 ps-4.5 pe-3 pt-3">
        <div className="flex min-w-0 flex-1 basis-56 flex-wrap gap-x-2">
          <Text size="label" weight="medium">
            {title}
          </Text>
          <Text size="label" tone="muted">
            {hint}
          </Text>
        </div>
        <CopyButton
          label="Copy prompt for your agent"
          text="Copy prompt"
          value={prompt}
          variant="solid"
        />
      </div>
      <div
        className={cn(
          "px-4.5 pt-2",
          !isLong && "pb-4",
          isLong &&
            !isOpen &&
            "h-21 overflow-hidden mask-linear-180 mask-linear-from-40% mask-linear-to-100%"
        )}
        id={contentId}
      >
        <Text
          as="p"
          className="wrap-anywhere whitespace-pre-wrap"
          mono
          size="label"
          tone="muted"
        >
          {prompt}
        </Text>
      </div>
      {isLong ? (
        <div className="px-2.5 pt-1 pb-2">
          <Button
            aria-controls={contentId}
            aria-expanded={isOpen}
            onClick={() => setIsOpen((wasOpen) => !wasOpen)}
            size="xs"
            variant="quiet"
          >
            {isOpen ? "Show less" : "Show the whole prompt"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
