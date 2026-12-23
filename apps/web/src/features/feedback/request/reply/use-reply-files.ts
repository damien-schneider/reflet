"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { useState } from "react";
import type { Attachment } from "@/components/message/attachment-list";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import { picturesOf } from "@/components/written/outside-media";
import type {
  ReplyDraftState,
  ReplyMode,
} from "@/features/feedback/request/reply/use-reply-draft";
import { previewFile } from "@/lib/file-preview";

const MAX_FILES = 10;

interface PendingFile extends Attachment {
  id: string;
  mode: ReplyMode;
}

/** Pictures on a reply. They go up at once and wait on the draft. */
export function useReplyFiles({ drafts, keepMode, write }: ReplyDraftState) {
  const { mode } = drafts;
  const { files: ready } = drafts[mode];
  const [pending, setPending] = useState<readonly PendingFile[]>([]);
  const { uploadFile } = useImageUpload({
    onError: (problem) => toast.error(problem),
  });

  const upload = async (file: File) => {
    const id = crypto.randomUUID();
    const preview = previewFile(file);
    setPending((files) => [
      ...files,
      {
        contentType: file.type,
        filename: file.name,
        id,
        isUploading: true,
        mode,
        url: preview.url,
      },
    ]);
    const uploaded = await uploadFile(file);
    setPending((files) => files.filter((other) => other.id !== id));
    preview.free();
    if (uploaded) {
      write(mode, ({ files }) => ({ files: [...files, uploaded.url] }));
    }
  };

  const waiting = pending.filter((file) => file.mode === mode);
  const addFiles = (files: File[]) => {
    keepMode();
    const room = MAX_FILES - ready.length - waiting.length;
    if (files.length > room) {
      toast.error(`A reply holds up to ${MAX_FILES} pictures.`);
    }
    for (const file of files.slice(0, Math.max(0, room))) {
      upload(file);
    }
  };

  return {
    addFiles,
    attachments: [...picturesOf(ready, { by: "team" }), ...waiting],
    isUploading: waiting.length > 0,
    removeFile: ({ url }: Attachment) =>
      write(mode, ({ files }) => ({
        files: files.filter((file) => file !== url),
      })),
  };
}
