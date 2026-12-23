"use client";

import type { RefObject } from "react";
import { useEffect, useRef } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { ComposerField } from "@/components/message/composer/composer-well";
import { useComposerSend } from "@/components/message/composer/use-composer-send";

/** What stays of a draft, from how it reads by then. */
export type TextRest = (current: string) => string;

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
  /**
   * Apply `rest` to the draft where it is kept. By the time a message is
   * stored, people may have left, come back and started the next one, which
   * this composer cannot see.
   */
  onSent: (rest: TextRest) => void;
  onValueChange: (value: string) => void;
  placeholder: string;
  value: string;
}

interface ComposerState {
  canSend: boolean;
  error: string | null;
  field: ComposerField;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  isSending: boolean;
  /** Steps out of the field, so the keys of the page work. The draft stays. */
  leave: () => void;
  onModeChange?: (mode: ComposerMode) => void;
}

/** False when somebody went on with something else while it was sent. */
const isInForm = (field: HTMLTextAreaElement | null): boolean =>
  field?.form?.contains(document.activeElement) === true;

/** The draft on screen. Null once the composer is gone. */
function useOpenMode(mode: ComposerMode) {
  const openModeRef = useRef<ComposerMode | null>(null);
  useEffect(() => {
    openModeRef.current = mode;
    return () => {
      openModeRef.current = null;
    };
  }, [mode]);
  return openModeRef;
}

/** The draft, when it may go, and what happens when it fails. */
export function useComposer({
  disabledReason,
  hasAttachments = false,
  inputRef: givenRef,
  mode,
  onModeChange,
  onSend,
  onSent,
  onValueChange,
  placeholder,
  value,
}: ComposerDraft): ComposerState {
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = givenRef ?? ownRef;
  const hasLeftRef = useRef(false);
  const openModeRef = useOpenMode(mode);
  const isDisabled = disabledReason !== undefined;
  const text = value.trim();
  const canSend = !isDisabled && (text !== "" || hasAttachments);
  const sending = {
    isOpen: () => openModeRef.current === mode,
    mode,
    onSend: () => onSend({ mode, text }),
    onSent: () => {
      onSent((current) => (current === value ? "" : current));
      // Safari gives no focus to a pressed button: then it is nowhere.
      const isNowhere = document.activeElement === document.body;
      if (isInForm(inputRef.current) || (isNowhere && !hasLeftRef.current)) {
        inputRef.current?.focus();
      }
    },
  };
  // Each on its own: while a note is stored, people already write the reply.
  const sends = {
    note: useComposerSend(sending),
    reply: useComposerSend(sending),
  };
  const { clearError, error, isSending, send } = sends[mode];
  return {
    canSend,
    error,
    field: {
      disabled: isDisabled || isSending,
      onChange: (next) => {
        clearError();
        onValueChange(next);
      },
      onSubmit: () => {
        if (canSend) {
          hasLeftRef.current = false;
          send();
        }
      },
      placeholder,
      value,
    },
    inputRef,
    isSending,
    leave: () => {
      hasLeftRef.current = true;
      inputRef.current?.blur();
    },
    onModeChange:
      onModeChange &&
      ((next) => {
        clearError();
        onModeChange(next);
        inputRef.current?.focus();
      }),
  };
}
