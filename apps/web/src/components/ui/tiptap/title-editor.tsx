"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type React from "react";
import { useEffect, useRef } from "react";
import "@/components/ui/tiptap/styles.css";

const toTitleDoc = (text: string) => ({
  content: text
    ? [{ content: [{ text, type: "text" }], type: "paragraph" }]
    : [{ type: "paragraph" }],
  type: "doc",
});

interface TitleKeys {
  onEnter?: () => void;
  onSubmit?: () => void;
}

interface TiptapTitleEditorProps extends TitleKeys {
  "aria-label"?: string;
  className?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  placeholder?: string;
  /** "display" for a title that heads a page of its own. */
  size?: "display" | "heading-2";
  style?: React.CSSProperties;
  takesFocus?: boolean;
  value: string;
}

type TitleEditorOptions = Omit<
  TiptapTitleEditorProps,
  "className" | "size" | "style"
>;

/** One line of text: Enter leaves it, with Cmd or Ctrl it submits. */
const titleExtensions = (placeholder: string) => [
  StarterKit.configure({
    blockquote: false,
    bold: false,
    bulletList: false,
    code: false,
    codeBlock: false,
    hardBreak: false,
    heading: false,
    horizontalRule: false,
    italic: false,
    orderedList: false,
    strike: false,
  }),
  Placeholder.configure({ emptyEditorClass: "is-editor-empty", placeholder }),
];

/** The editor keeps its first handlers, so it asks for the latest ones. */
function useTitleKeys({ onEnter, onSubmit }: TitleKeys) {
  const latest = useRef<TitleKeys>({ onEnter, onSubmit });

  useEffect(() => {
    latest.current = { onEnter, onSubmit };
  }, [onEnter, onSubmit]);

  return (_view: unknown, event: KeyboardEvent): boolean => {
    if (event.key !== "Enter") {
      return false;
    }
    event.preventDefault();
    const { current } = latest;
    if (event.metaKey || event.ctrlKey) {
      current.onSubmit?.();
    } else {
      current.onEnter?.();
    }
    return true;
  };
}

function useTitleEditor({
  "aria-label": ariaLabel = "Title",
  disabled = false,
  onChange,
  onEnter,
  onSubmit,
  placeholder = "Untitled",
  takesFocus = false,
  value,
}: TitleEditorOptions) {
  const handleKeyDown = useTitleKeys({ onEnter, onSubmit });
  const editor = useEditor({
    autofocus: takesFocus,
    content: toTitleDoc(value),
    editable: !disabled,
    editorProps: {
      attributes: {
        "aria-label": ariaLabel,
        "aria-multiline": "false",
        class: "tiptap-title-editor outline-none w-full",
        role: "textbox",
      },
      handleKeyDown,
    },
    extensions: titleExtensions(placeholder),
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getText());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getText()) {
      editor.commands.setContent(toTitleDoc(value), { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    // Without the flag it counts as a change to the title, and gets saved.
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  return editor;
}

export function TiptapTitleEditor({
  className,
  size = "heading-2",
  style,
  ...options
}: TiptapTitleEditorProps) {
  const editor = useTitleEditor(options);

  return (
    <div
      className={cn(
        "w-full",
        options.disabled && "cursor-not-allowed opacity-50",
        className
      )}
      data-title-editor=""
      style={style}
    >
      <Text as="div" size={size} weight="medium">
        <EditorContent editor={editor} />
      </Text>
    </div>
  );
}
