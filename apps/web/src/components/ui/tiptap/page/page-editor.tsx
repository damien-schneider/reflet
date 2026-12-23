"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { EditorContent } from "@tiptap/react";
import { useTiptapMarkdownEditor } from "@/components/ui/tiptap/hooks/use-editor";
import { ImageBubbleMenu } from "@/components/ui/tiptap/image/image-bubble-menu";
import { EditorTools } from "@/components/ui/tiptap/page/editor-tools";
import { MediaFileInputs } from "@/components/ui/tiptap/page/media-file-inputs";
import "@/components/ui/tiptap/styles.css";
import "@/components/ui/tiptap/page/page.css";

interface PageEditorProps {
  "aria-label": string;
  disabled?: boolean;
  /** Between the tools and the text: a title. It gets a way into the text. */
  head: (focusText: () => void) => React.ReactNode;
  onChange: (markdown: string) => void;
  placeholder: string;
  /** At the far end of the tools. */
  tools?: React.ReactNode;
  value: string;
}

/** A markdown editor that is the page, with its tools on top. */
export function PageEditor({
  "aria-label": label,
  disabled = false,
  head,
  onChange,
  placeholder,
  tools,
  value,
}: PageEditorProps) {
  const {
    editor,
    handleImageChange,
    handleImageUpload,
    handleVideoChange,
    imageInputRef,
    isUploading,
    uploadProgress,
    videoInputRef,
  } = useTiptapMarkdownEditor({
    "aria-label": label,
    disabled,
    minimal: true,
    onChange,
    placeholder,
    value,
  });

  return (
    <div className="flex flex-col">
      <div className="bg-background sticky top-14 z-1 -mx-2 flex min-h-9 items-center justify-between gap-2">
        {editor ? (
          <EditorTools editor={editor} onImage={handleImageUpload} />
        ) : null}
        {tools}
      </div>
      {head(() => {
        // The command waits a frame, and a fast typist does not.
        editor?.view.focus();
        editor?.commands.focus("start");
      })}
      <div className="tiptap-page relative">
        <EditorContent editor={editor} />
        {editor && !disabled ? <ImageBubbleMenu editor={editor} /> : null}
      </div>
      <Text as="p" role="status" size="label" tone="muted">
        {isUploading ? uploadProgress : null}
      </Text>
      <MediaFileInputs
        imageInputRef={imageInputRef}
        onImageChange={handleImageChange}
        onVideoChange={handleVideoChange}
        videoInputRef={videoInputRef}
      />
    </div>
  );
}
