"use client";

import { useAtom, useStore } from "jotai";
import { useState } from "react";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import type { ChangeDraft } from "@/features/portal/ideas/composer/draft/use-idea-draft";
import { ideaUploadsAtom } from "@/store/portal-drafts";

/** Uploads pictures and puts them on the draft once all of them arrived. */
export function useIdeaPictures(organizationId: string, change: ChangeDraft) {
  const store = useStore();
  const [uploads, setUploads] = useAtom(ideaUploadsAtom);
  const [problem, setProblem] = useState<string | null>(null);
  const { uploadImage } = useImageUpload({ onError: setProblem });

  const waitFor = (upload: string | undefined) =>
    setUploads((current) => ({ ...current, [organizationId]: upload }));

  const add = async (picked: File[]) => {
    const upload = crypto.randomUUID();
    setProblem(null);
    waitFor(upload);
    // Signing out reaches only what is in use, and the composer may be gone.
    const stopListening = store.sub(ideaUploadsAtom, () => undefined);
    const uploaded = await Promise.all(picked.map(uploadImage));
    const isForThisIdea = store.get(ideaUploadsAtom)[organizationId] === upload;
    stopListening();
    if (isForThisIdea) {
      waitFor(undefined);
      change(({ files }) => ({
        files: [...files, ...uploaded.filter((url) => url !== null)],
      }));
    }
  };

  return {
    add,
    /** For when the idea is posted: what is still on its way is not for the next one. */
    forget: () => waitFor(undefined),
    isUploading: uploads[organizationId] !== undefined,
    problem,
  };
}
