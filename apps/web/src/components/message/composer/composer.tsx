"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { useId } from "react";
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
import type { ComposerDraft } from "@/components/message/composer/use-composer";
import { useComposer } from "@/components/message/composer/use-composer";
import { submitWith } from "@/lib/submit-with";

interface ComposerProps
  extends Omit<ComposerToolsProps, "isDisabled" | "isSending" | "mode">,
    Omit<ComposerDraft, "mode" | "onModeChange" | "placeholder"> {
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
  /** Starts tall, where somebody has a story to tell. */
  isRoomy?: boolean;
  /** What the field is called out loud. */
  label?: string;
  /** `inline` puts the button and the paperclip inside the well. */
  layout?: "inline" | "stacked";
  mode?: ComposerMode;
  placeholder?: string;
  recipientName?: string | null;
  sendLabel?: string;
  /** Chat habits: Enter sends and Shift+Enter breaks the line. */
  sendOnEnter?: boolean;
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

interface ComposerRowProps {
  foot: ReactNode;
  isInline: boolean;
  sendButton: ReactNode;
  tools: ComposerToolsProps;
}

/** The line under the well. An inline composer keeps only the status. */
function ComposerRow({ foot, isInline, sendButton, tools }: ComposerRowProps) {
  if (isInline) {
    return foot;
  }
  return (
    <div className="flex flex-wrap items-center gap-x-0.5 gap-y-2">
      <ComposerTools {...tools} />
      {foot}
      <div className="ml-auto">{sendButton}</div>
    </div>
  );
}

interface InlineEndProps {
  composer: ComposerProps;
  sendButton: ReactNode;
}

/** What an inline composer keeps inside the well, after the text. */
function InlineEnd({ composer, sendButton }: InlineEndProps) {
  return (
    <>
      <ComposerTools
        accept={composer.accept}
        isDisabled={composer.disabledReason !== undefined}
        mode="reply"
        onFiles={composer.onFiles}
      />
      {sendButton}
    </>
  );
}

interface ComposerStatusProps {
  composer: ComposerProps;
  error: string | null;
  id: string;
}

function ComposerStatus({ composer, error, id }: ComposerStatusProps) {
  const { layout, onFiles, onModeChange, onSuggest } = composer;
  const hasTools = Boolean(onModeChange || onFiles || onSuggest);
  return (
    <ComposerFoot
      audience={audienceFor(composer)}
      className={cn(
        layout === "inline" ? "empty:hidden" : "flex-1",
        layout !== "inline" &&
          hasTools &&
          "order-first basis-full @lg:order-none @lg:ml-2 @lg:basis-0"
      )}
      error={error}
      id={id}
    />
  );
}

export function Composer(props: ComposerProps) {
  const { layout = "stacked", mode = "reply", sendOnEnter = false } = props;
  const placeholder =
    props.placeholder ?? composerPlaceholder(mode, props.recipientName);
  const isNote = mode === "note";
  const isInline = layout === "inline";
  const isDisabled = props.disabledReason !== undefined;
  const footId = useId();
  const { canSend, error, field, inputRef, isSending, leave, onModeChange } =
    useComposer({ ...props, mode, placeholder });
  const sendButton = (
    <ComposerSend
      canSend={canSend}
      isSending={isSending}
      label={props.sendLabel ?? (isNote ? "Add note" : "Send")}
      mode={mode}
      sendOnEnter={sendOnEnter}
    />
  );
  return (
    <form
      className={cn(
        "@container flex w-full flex-col",
        isInline ? "gap-2" : "gap-3",
        props.className
      )}
      onSubmit={submitWith(field.onSubmit)}
    >
      <ComposerWell
        attachments={props.attachments}
        describedBy={footId}
        editor={props.editor}
        field={field}
        inputRef={inputRef}
        isDisabled={isDisabled}
        isInline={isInline}
        isRoomy={props.isRoomy ?? false}
        label={props.label ?? (isNote ? "Team note" : "Message")}
        onFiles={props.onFiles}
        onLeave={leave}
        sendOnEnter={sendOnEnter}
      >
        {isInline && <InlineEnd composer={props} sendButton={sendButton} />}
      </ComposerWell>
      <ComposerRow
        foot={<ComposerStatus composer={props} error={error} id={footId} />}
        isInline={isInline}
        sendButton={sendButton}
        tools={{ ...props, isDisabled, isSending, mode, onModeChange }}
      />
    </form>
  );
}
