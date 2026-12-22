"use client";

import type { RefObject } from "react";
import { useRef } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { ComposerField } from "@/components/message/composer/composer-well";
import { useComposerSend } from "@/components/message/composer/use-composer-send";

export interface ComposerDraft {
  disabledReason?: string;
  hasAttachments?: boolean;
  /** To move focus into the field from outside, e.g. with a shortcut. */
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  mode: ComposerMode;
  onModeChange?: (mode: ComposerMode) => void;
  /**
   * Resolves once stored. If it rejects, the text stays and people retry.
   * Resolve to `false` to keep the text without an error.
   */
  onSend: (draft: { mode: ComposerMode; text: string }) => Promise<unknown>;
  onValueChange: (value: string) => void;
  placeholder: string;
  value: string;
}

interface ComposerState {
  canSend: boolean;
  changeMode?: (mode: ComposerMode) => void;
  error: string | null;
  field: ComposerField;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  isSending: boolean;
}

/** The draft, when it may go, and what happens when it fails. */
export function useComposer({
  disabledReason,
  hasAttachments = false,
  inputRef: givenRef,
  mode,
  onModeChange,
  onSend,
  onValueChange,
  placeholder,
  value,
}: ComposerDraft): ComposerState {
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = givenRef ?? ownRef;
  const isDisabled = disabledReason !== undefined;
  const text = value.trim();
  const canSend = !isDisabled && (text !== "" || hasAttachments);
  const { clearError, error, isSending, send } = useComposerSend({
    onSend: () => onSend({ mode, text }),
    onSent: () => {
      onValueChange("");
      inputRef.current?.focus();
    },
  });
  return {
    canSend,
    changeMode:
      onModeChange &&
      ((next) => {
        clearError();
        onModeChange(next);
        inputRef.current?.focus();
      }),
    error,
    field: {
      disabled: isDisabled || isSending,
      onChange: (next) => {
        clearError();
        onValueChange(next);
      },
      onSubmit: () => {
        if (canSend) {
          send();
        }
      },
      placeholder,
      value,
    },
    inputRef,
    isSending,
  };
}
