"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import {
  LockSimpleIcon,
  PaperclipIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import { useRef } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";

function AttachButton({
  accept,
  isDisabled,
  onFiles,
}: {
  accept?: string;
  isDisabled: boolean;
  onFiles: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Input
        accept={accept}
        aria-label="Attach files"
        className="hidden"
        multiple
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length > 0) {
            onFiles(files);
          }
        }}
        ref={inputRef}
        type="file"
      />
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              aria-label="Attach a file"
              disabled={isDisabled}
              focusableWhenDisabled
              iconOnly
              onClick={() => inputRef.current?.click()}
              size="md"
              variant="quiet"
            />
          }
        >
          <PaperclipIcon aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>Attach a file</TooltipContent>
      </Tooltip>
    </>
  );
}

export interface ComposerToolsProps {
  accept?: string;
  isDisabled: boolean;
  /** A suggestion would replace the words that are on their way. */
  isSending?: boolean;
  isSuggesting?: boolean;
  mode: ComposerMode;
  /** Turns the paperclip on, along with dropping and pasting files. */
  onFiles?: (files: File[]) => void;
  /** Turns the Note switch on. Leave it out where notes cannot be stored. */
  onModeChange?: (mode: ComposerMode) => void;
  /** Turns "Suggest reply" on. */
  onSuggest?: () => void;
}

export function ComposerTools({
  accept,
  isDisabled,
  isSending = false,
  isSuggesting = false,
  mode,
  onFiles,
  onModeChange,
  onSuggest,
}: ComposerToolsProps) {
  const isNote = mode === "note";
  return (
    <>
      {onModeChange ? (
        <Button
          aria-pressed={isNote}
          className="[--cui-button-padding-inline:0.625rem]"
          disabled={isDisabled}
          focusableWhenDisabled
          onClick={() => onModeChange(isNote ? "reply" : "note")}
          size="md"
          variant={isNote ? "solid" : "quiet"}
        >
          <LockSimpleIcon aria-hidden="true" />
          Note
        </Button>
      ) : null}
      {onFiles ? (
        <AttachButton
          accept={accept}
          isDisabled={isDisabled}
          onFiles={onFiles}
        />
      ) : null}
      {onSuggest && !isNote ? (
        <Button
          aria-busy={isSuggesting || undefined}
          className="[--cui-button-padding-inline:0.625rem]"
          disabled={isDisabled || isSending || isSuggesting}
          focusableWhenDisabled
          onClick={onSuggest}
          size="md"
          variant="quiet"
        >
          <SparkleIcon aria-hidden="true" className="text-olive" />
          {isSuggesting ? (
            "Writing…"
          ) : (
            <span>
              Suggest <span className="sr-only @md:not-sr-only">reply</span>
            </span>
          )}
        </Button>
      ) : null}
    </>
  );
}
