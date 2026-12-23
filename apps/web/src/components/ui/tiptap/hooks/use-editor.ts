"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { useDebouncedCallback } from "@tanstack/react-pacer";
import type { Editor, UseEditorOptions } from "@tiptap/react";
import { useEditor as useTiptapEditor } from "@tiptap/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createExtensions } from "@/components/ui/tiptap/editor-extensions";
import { markdownOf } from "@/components/ui/tiptap/editor-markdown";
import { createEditorProps } from "@/components/ui/tiptap/editor-props";
import type { MediaUploadResult } from "@/components/ui/tiptap/media/use-media-upload";
import { useMediaUpload } from "@/components/ui/tiptap/media/use-media-upload";

interface UseTiptapMarkdownEditorOptions {
  "aria-label": string;
  debounceMs?: number;
  disabled?: boolean;
  editable?: boolean;
  holdsOutsideMedia?: boolean;
  maxLength?: number;
  minimal?: boolean;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  value: string;
}

interface UseTiptapMarkdownEditorReturn {
  characterCount: number;
  editor: Editor | null;
  handleImageChange: (
    event: React.ChangeEvent<HTMLInputElement>
  ) => Promise<void>;
  handleImageUpload: () => void;
  handleVideoChange: (
    event: React.ChangeEvent<HTMLInputElement>
  ) => Promise<void>;
  handleVideoUpload: () => void;
  imageInputRef: React.RefObject<HTMLInputElement | null>;
  isAtLimit: boolean;
  isNearLimit: boolean;
  isUploading: boolean;
  uploadProgress: string | null;
  videoInputRef: React.RefObject<HTMLInputElement | null>;
}

const insertMedia = (editor: Editor, { type, url }: MediaUploadResult) => {
  if (type === "image") {
    editor.chain().focus().setImage({ src: url }).run();
  } else if (type === "video") {
    editor
      .chain()
      .focus()
      .insertContent({ attrs: { src: url }, type: "video" })
      .run();
  }
};

/** The hidden file inputs, and where a picked file goes. */
function useEditorMedia(editorRef: React.RefObject<Editor | null>) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const { uploadMedia, isUploading, uploadProgress } = useMediaUpload({
    onError: (problem) => {
      toast.error(problem);
    },
    onSuccess: (result) => {
      if (editorRef.current) {
        insertMedia(editorRef.current, result);
      }
    },
  });

  const handleMediaChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      await uploadMedia(file);
    }
    event.target.value = "";
  };

  return {
    fields: {
      handleImageChange: handleMediaChange,
      handleImageUpload: () => imageInputRef.current?.click(),
      handleVideoChange: handleMediaChange,
      handleVideoUpload: () => videoInputRef.current?.click(),
      imageInputRef,
      isUploading,
      uploadProgress,
      videoInputRef,
    },
    uploadMedia,
  };
}

interface SyncedEditorOptions
  extends Pick<UseEditorOptions, "editorProps" | "extensions" | "onUpdate"> {
  canEdit: boolean;
  value: string;
}

/** An editor that stays in step with the value and the rights it gets. */
function useSyncedEditor({ canEdit, value, ...options }: SyncedEditorOptions) {
  const editor = useTiptapEditor({
    ...options,
    content: value,
    editable: canEdit,
    immediatelyRender: false,
  });

  useEffect(() => {
    if (editor && value !== markdownOf(editor.storage)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    // Without the flag it counts as a change to the text, and gets saved.
    editor?.setEditable(canEdit, false);
  }, [editor, canEdit]);

  return editor;
}

const countCharacters = (editor: Editor | null): number =>
  editor?.storage.characterCount?.characters() ?? 0;

/** How long the text is while it is written, and how close to the limit. */
function useTextLength(editor: Editor | null, maxLength: number | undefined) {
  const characterCount = useSyncExternalStore(
    (onChange) => {
      editor?.on("transaction", onChange);
      return () => {
        editor?.off("transaction", onChange);
      };
    },
    () => countCharacters(editor),
    () => 0
  );
  return {
    characterCount,
    isAtLimit: maxLength ? characterCount >= maxLength : false,
    isNearLimit: maxLength ? characterCount > maxLength * 0.9 : false,
  };
}

export function useTiptapMarkdownEditor({
  "aria-label": label,
  debounceMs = 0,
  disabled = false,
  editable = true,
  holdsOutsideMedia,
  maxLength,
  minimal = false,
  onChange,
  onSubmit,
  placeholder = "Write something… Type / for commands",
  value,
}: UseTiptapMarkdownEditorOptions): UseTiptapMarkdownEditorReturn {
  const editorRef = useRef<Editor>(null);
  const debouncedOnChange = useDebouncedCallback(onChange, {
    wait: debounceMs,
  });
  const { fields, uploadMedia } = useEditorMedia(editorRef);

  const editor = useSyncedEditor({
    canEdit: editable && !disabled,
    editorProps: createEditorProps({ label, minimal, onSubmit, uploadMedia }),
    extensions: createExtensions({
      holdsOutsideMedia,
      maxLength,
      onImageUpload: fields.handleImageUpload,
      onVideoUpload: fields.handleVideoUpload,
      placeholder,
    }),
    onUpdate: ({ editor: ed }) => {
      const save = debounceMs > 0 ? debouncedOnChange : onChange;
      save(markdownOf(ed.storage));
    },
    value,
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);
  const textLength = useTextLength(editor, maxLength);

  return { ...fields, ...textLength, editor };
}
