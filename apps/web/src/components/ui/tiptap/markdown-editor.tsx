"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EditorContent } from "@tiptap/react";
import { useTiptapMarkdownEditor } from "@/components/ui/tiptap/hooks/use-editor";
import { ImageBubbleMenu } from "@/components/ui/tiptap/image/image-bubble-menu";
import { MediaFileInputs } from "@/components/ui/tiptap/page/media-file-inputs";
import "@/components/ui/tiptap/styles.css";

interface CharacterCounterProps {
  characterCount: number;
  isAtLimit: boolean;
  isNearLimit: boolean;
  maxLength: number;
}

function counterTone({
  isAtLimit,
  isNearLimit,
}: Pick<CharacterCounterProps, "isAtLimit" | "isNearLimit">) {
  if (isAtLimit) {
    return "danger";
  }
  return isNearLimit ? "warning" : "muted";
}

function CharacterCounter({
  characterCount,
  maxLength,
  ...limits
}: CharacterCounterProps) {
  return (
    <Text as="span" numeric size="label" tone={counterTone(limits)}>
      {characterCount}/{maxLength}
    </Text>
  );
}

interface EditorFooterProps extends Omit<CharacterCounterProps, "maxLength"> {
  isUploading: boolean;
  maxLength?: number;
  uploadProgress: string | null;
}

function EditorFooter({
  isUploading,
  uploadProgress,
  maxLength,
  ...counter
}: EditorFooterProps) {
  return (
    <div className="mt-2 flex items-center justify-between">
      <Text
        aria-live="polite"
        as="span"
        role="status"
        size="label"
        tone="muted"
      >
        {isUploading ? uploadProgress : null}
      </Text>
      {maxLength ? (
        <CharacterCounter maxLength={maxLength} {...counter} />
      ) : null}
    </div>
  );
}

interface ContainerStyleOptions {
  className?: string;
  disabled: boolean;
  isInteractive: boolean;
  minimal: boolean;
}

function getContainerClassName({
  className,
  disabled,
  isInteractive,
  minimal,
}: ContainerStyleOptions) {
  if (minimal) {
    return cn("w-full", disabled && "cursor-not-allowed opacity-50", className);
  }
  return cn(
    "border-input dark:bg-input/30 rounded-lg border bg-transparent px-2.5 py-2",
    isInteractive &&
      "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]",
    disabled && "bg-input/50 dark:bg-input/80 cursor-not-allowed opacity-50",
    className
  );
}

interface TiptapMarkdownEditorProps {
  "aria-label": string;
  className?: string;
  debounceMs?: number;
  disabled?: boolean;
  editable?: boolean;
  /** For a text of somebody outside the team, whose pictures may watch. */
  holdsOutsideMedia?: boolean;
  maxLength?: number;
  minimal?: boolean;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  value: string;
}

export function TiptapMarkdownEditor({
  "aria-label": label,
  value,
  onChange,
  placeholder = "Write something… Type / for commands",
  disabled = false,
  className,
  maxLength,
  editable = true,
  holdsOutsideMedia,
  minimal = false,
  debounceMs = 0,
  onSubmit,
}: TiptapMarkdownEditorProps) {
  const {
    editor,
    imageInputRef,
    videoInputRef,
    handleImageChange,
    handleVideoChange,
    isUploading,
    uploadProgress,
    characterCount,
    isNearLimit,
    isAtLimit,
  } = useTiptapMarkdownEditor({
    "aria-label": label,
    debounceMs,
    disabled,
    editable,
    holdsOutsideMedia,
    maxLength,
    minimal,
    onChange,
    onSubmit,
    placeholder,
    value,
  });

  const isInteractive = editable && !disabled;

  const showFooter = !minimal || isUploading || Boolean(maxLength);

  return (
    <div
      className={getContainerClassName({
        className,
        disabled,
        isInteractive,
        minimal,
      })}
      data-slot="tiptap-markdown-editor"
    >
      <div className="relative">
        <EditorContent editor={editor} />
        {editor && isInteractive && <ImageBubbleMenu editor={editor} />}
      </div>

      <MediaFileInputs
        imageInputRef={imageInputRef}
        onImageChange={handleImageChange}
        onVideoChange={handleVideoChange}
        videoInputRef={videoInputRef}
      />

      {showFooter && (
        <EditorFooter
          characterCount={characterCount}
          isAtLimit={isAtLimit}
          isNearLimit={isNearLimit}
          isUploading={isUploading}
          maxLength={maxLength}
          uploadProgress={uploadProgress}
        />
      )}
    </div>
  );
}
