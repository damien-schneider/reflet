"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { useState } from "react";
import type { Attachment } from "@/components/message/attachment-list";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import type { ReplyDraftState } from "@/features/feedback/request/reply/use-reply-draft";
import { picturesOf } from "@/features/feedback/request/thread/pictures";
import { previewFile } from "@/lib/file-preview";

const MAX_FILES = 10;

interface PendingFile extends Attachment {
  id: string;
}

/** Pictures on a reply. They go up at once and wait on the draft. */
export function useReplyFiles({ change, draft }: ReplyDraftState) {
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
        url: preview.url,
      },
    ]);
    const uploaded = await uploadFile(file);
    setPending((files) => files.filter((other) => other.id !== id));
    preview.free();
    if (uploaded) {
      change((current) => ({ files: [...current.files, uploaded.url] }));
    }
  };

  const addFiles = (files: File[]) => {
    const room = MAX_FILES - draft.files.length - pending.length;
    if (files.length > room) {
      toast.error(`A reply holds up to ${MAX_FILES} pictures.`);
    }
    for (const file of files.slice(0, Math.max(0, room))) {
      upload(file);
    }
  };

  return {
    addFiles,
    attachments: [...picturesOf(draft.files), ...pending],
    isUploading: pending.length > 0,
    removeFile: ({ url }: Attachment) =>
      change((current) => ({
        files: current.files.filter((file) => file !== url),
      })),
  };
}
