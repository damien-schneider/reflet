import { cn } from "@ctrl-ui/react/lib/cn";
import type { Editor } from "@tiptap/core";

type EditorProps = Editor["options"]["editorProps"];

interface CreateEditorPropsOptions {
  minimal: boolean;
  uploadMedia: (file: File) => void;
}

const isMedia = ({ type }: { type: string }): boolean =>
  type.startsWith("image/") || type.startsWith("video/");

const pastedMedia = (event: ClipboardEvent): File | null => {
  const item = [...(event.clipboardData?.items ?? [])].find(isMedia);
  return item?.getAsFile() ?? null;
};

const droppedMedia = (event: DragEvent): File | null => {
  const file = event.dataTransfer?.files[0];
  return file && isMedia(file) ? file : null;
};

/** Pictures and videos that are pasted or dropped are uploaded. */
export function createEditorProps({
  minimal,
  uploadMedia,
}: CreateEditorPropsOptions) {
  const take = (event: Event, file: File | null): boolean => {
    if (!file) {
      return false;
    }
    event.preventDefault();
    uploadMedia(file);
    return true;
  };

  return {
    attributes: {
      class: cn(
        "w-full outline-none",
        minimal
          ? "tiptap-minimal-editor min-h-24"
          : "tiptap-markdown-editor min-h-32"
      ),
    },
    handleDrop: (...[, event, , isMovedInside]) =>
      !isMovedInside && take(event, droppedMedia(event)),
    handlePaste: (_view, event) => take(event, pastedMedia(event)),
  } satisfies EditorProps;
}
