import { cn } from "@ctrl-ui/react/lib/cn";
import type { Editor } from "@tiptap/core";
import { keydownHandler } from "@tiptap/pm/keymap";

type EditorProps = Editor["options"]["editorProps"];

interface CreateEditorPropsOptions {
  /** What the text is, for people who cannot see where it stands. */
  label: string;
  minimal: boolean;
  onSubmit?: () => void;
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

const submitWith = (onSubmit: () => void) =>
  keydownHandler({
    "Mod-Enter": () => {
      onSubmit();
      return true;
    },
  });

/**
 * Pictures and videos that are pasted or dropped are uploaded. Mod-Enter sends
 * the text where somebody waits for it.
 */
export function createEditorProps({
  label,
  minimal,
  onSubmit,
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
      "aria-label": label,
      class: cn(
        "w-full outline-none",
        minimal
          ? "tiptap-minimal-editor min-h-24"
          : "tiptap-markdown-editor min-h-32"
      ),
    },
    handleDrop: (...[, event, , isMovedInside]) =>
      !isMovedInside && take(event, droppedMedia(event)),
    handleKeyDown: onSubmit && submitWith(onSubmit),
    handlePaste: (_view, event) => take(event, pastedMedia(event)),
  } satisfies EditorProps;
}
