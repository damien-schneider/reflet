"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { useId, useRef } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import {
  composerPlaceholder,
  noteAudience,
} from "@/components/message/composer/composer-copy";
import type { ComposerAudience } from "@/components/message/composer/composer-foot";
import { ComposerFoot } from "@/components/message/composer/composer-foot";
import { ComposerSend } from "@/components/message/composer/composer-send";
import type { ComposerToolsProps } from "@/components/message/composer/composer-tools";
import { ComposerTools } from "@/components/message/composer/composer-tools";
import type { ComposerField } from "@/components/message/composer/composer-well";
import { ComposerWell } from "@/components/message/composer/composer-well";
import { useComposerSend } from "@/components/message/composer/use-composer-send";

interface ComposerProps
  extends Omit<ComposerToolsProps, "isDisabled" | "mode"> {
  /** Files already on the draft. They sit under the text, inside the well. */
  attachments?: ReactNode;
  audience?: ComposerAudience;
  className?: string;
  /** Why nobody can write here: "Reopen the conversation to reply." */
  disabledReason?: string;
  /**
   * Replaces the text field with another one. The argument fits the rich text
   * editor: `(field) => <TiptapMarkdownEditor {...field} minimal />`.
   */
  editor?: (field: ComposerField) => ReactNode;
  /** The draft has something to send besides text. */
  hasAttachments?: boolean;
  /** What the field is called out loud. */
  label?: string;
  /** `inline` puts the button inside the well and shows no tools. */
  layout?: "inline" | "stacked";
  mode?: ComposerMode;
  /** Resolves once stored. If it rejects, the text stays and people retry. */
  onSend: (draft: { mode: ComposerMode; text: string }) => Promise<unknown>;
  onValueChange: (value: string) => void;
  placeholder?: string;
  recipientName?: string | null;
  sendLabel?: string;
  /** Chat habits: Enter sends and Shift+Enter breaks the line. */
  sendOnEnter?: boolean;
  value: string;
}

const audienceFor = ({
  audience,
  disabledReason,
  mode,
  recipientName,
}: ComposerProps): ComposerAudience | undefined => {
  if (disabledReason !== undefined) {
    return { channel: "chat", text: disabledReason };
  }
  return mode === "note"
    ? { channel: "team", text: noteAudience(recipientName) }
    : audience;
};

export function Composer(props: ComposerProps) {
  const {
    className,
    disabledReason,
    hasAttachments = false,
    layout = "stacked",
    mode = "reply",
    onModeChange,
    onSend,
    onValueChange,
    sendLabel = mode === "note" ? "Add note" : "Send",
    sendOnEnter = false,
    value,
  } = props;
  const footId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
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
  const submit = () => {
    if (canSend) {
      send();
    }
  };
  const isInline = layout === "inline";
  const hasTools = Boolean(onModeChange || props.onFiles || props.onSuggest);
  const sendButton = (
    <ComposerSend
      canSend={canSend}
      isSending={isSending}
      label={sendLabel}
      mode={mode}
      sendOnEnter={sendOnEnter}
    />
  );
  const foot = (
    <ComposerFoot
      audience={audienceFor(props)}
      className={cn(
        isInline ? "empty:hidden" : "flex-1",
        hasTools && "order-first basis-full @lg:order-none @lg:ml-2 @lg:basis-0"
      )}
      error={error}
      id={footId}
    />
  );
  return (
    <form
      className={cn(
        "@container flex w-full flex-col",
        isInline ? "gap-2" : "gap-3",
        className
      )}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <ComposerWell
        attachments={props.attachments}
        describedBy={footId}
        editor={props.editor}
        field={{
          disabled: isDisabled || isSending,
          onChange: (next) => {
            clearError();
            onValueChange(next);
          },
          onSubmit: submit,
          placeholder:
            props.placeholder ?? composerPlaceholder(mode, props.recipientName),
          value,
        }}
        inputRef={inputRef}
        isDisabled={isDisabled}
        isInline={isInline}
        label={props.label ?? (mode === "note" ? "Team note" : "Message")}
        onFiles={props.onFiles}
        sendOnEnter={sendOnEnter}
      >
        {isInline ? sendButton : null}
      </ComposerWell>
      {isInline ? (
        foot
      ) : (
        <div className="flex flex-wrap items-center gap-x-0.5 gap-y-2">
          <ComposerTools
            {...props}
            isDisabled={isDisabled}
            mode={mode}
            onModeChange={
              onModeChange &&
              ((next) => {
                clearError();
                onModeChange(next);
              })
            }
          />
          {foot}
          <div className="ml-auto">{sendButton}</div>
        </div>
      )}
    </form>
  );
}
