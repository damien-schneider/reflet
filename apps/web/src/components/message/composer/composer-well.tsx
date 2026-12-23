"use client";

import { useDropzone } from "@ctrl-ui/react/hooks/use-dropzone";
import { cn } from "@ctrl-ui/react/lib/cn";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import type { KeyboardEvent, ReactNode, Ref } from "react";

const NO_FILES: readonly File[] = [];

/** `disabled` drops the focus, and what people type on goes to the page. */
const LOOKS_DISABLED = { "aria-disabled": true, "data-disabled": "" } as const;

export interface ComposerField {
  disabled: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  value: string;
}

const isSendKey = (
  event: KeyboardEvent<HTMLElement>,
  sendOnEnter: boolean
): boolean => {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) {
    return false;
  }
  return event.metaKey || event.ctrlKey || (sendOnEnter && !event.shiftKey);
};

/** Not one that closed a list, or a word an input method was writing. */
const isWayOut = ({
  defaultPrevented,
  key,
  nativeEvent,
}: KeyboardEvent<HTMLElement>): boolean =>
  key === "Escape" && !(defaultPrevented || nativeEvent.isComposing);

interface ComposerWellProps {
  attachments?: ReactNode;
  /** The send button, when it lives inside the well. */
  children?: ReactNode;
  describedBy: string;
  editor?: (field: ComposerField) => ReactNode;
  field: ComposerField;
  inputRef: Ref<HTMLTextAreaElement>;
  isDisabled: boolean;
  isInline: boolean;
  isRoomy: boolean;
  label: string;
  onFiles?: (files: File[]) => void;
  onLeave: () => void;
  sendOnEnter: boolean;
}

export function ComposerWell({
  attachments,
  children,
  describedBy,
  editor,
  field,
  inputRef,
  isDisabled,
  isInline,
  isRoomy,
  label,
  onFiles,
  onLeave,
  sendOnEnter,
}: ComposerWellProps) {
  const { getRootProps, isDragActive } = useDropzone({
    disabled: isDisabled || !onFiles,
    onDrop: ({ acceptedFiles }) => {
      if (acceptedFiles.length > 0) {
        onFiles?.([...acceptedFiles]);
      }
    },
    value: NO_FILES,
  });
  return (
    <div
      {...getRootProps({
        className: cn(
          "bg-well ring-field-ring min-w-0 transition-shadow duration-(--duration-fast) ring-inset focus-within:ring-[1.5px]",
          isDragActive && "bg-selected ring-[1.5px]",
          isInline
            ? "flex items-end gap-2 rounded-lg p-0.5 pl-4"
            : "rounded-xl px-4.5 py-1.75",
          // The rich text editor brings its own inset.
          editor && !isInline && "px-1.5 py-0.5"
        ),
      })}
    >
      <div className={cn("min-w-0 flex-1", isInline && "self-center")}>
        {editor ? (
          editor(field)
        ) : (
          <Textarea
            aria-describedby={describedBy}
            aria-label={label}
            className={cn(
              "block [--cui-field-backdrop-filter:none] [--cui-field-background:transparent] [--cui-field-font-size:var(--text-body-lg)] [--cui-field-padding-inline:0px] [--cui-field-shadow:0_0_transparent]",
              isRoomy ? "min-h-31.5" : "min-h-10"
            )}
            data-focus-ring="none"
            onChange={(event) => field.onChange(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (isSendKey(event, sendOnEnter)) {
                event.preventDefault();
                field.onSubmit();
              } else if (isWayOut(event)) {
                onLeave();
              }
            }}
            placeholder={isDragActive ? "Drop it here" : field.placeholder}
            readOnly={field.disabled}
            ref={inputRef}
            rows={1}
            value={field.value}
            {...(isDisabled && LOOKS_DISABLED)}
          />
        )}
        {attachments ? <div className="pt-1 pb-2">{attachments}</div> : null}
      </div>
      {children ? (
        <div className="flex shrink-0 items-center gap-0.5 p-0.5">
          {children}
        </div>
      ) : null}
    </div>
  );
}
