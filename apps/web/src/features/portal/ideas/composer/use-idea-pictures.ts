"use client";

import { atom, useAtom, useStore } from "jotai";
import { useState } from "react";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import type { ChangeDraft } from "@/features/portal/ideas/composer/use-idea-draft";

/**
 * The pictures on their way to a draft, by workspace. Outside the composer,
 * like the draft: it still waits for them after a look at another idea.
 */
const uploadsAtom = atom<Readonly<Record<string, string | undefined>>>({});

/** Uploads pictures and puts them on the draft once all of them arrived. */
export function useIdeaPictures(organizationId: string, change: ChangeDraft) {
  const store = useStore();
  const [uploads, setUploads] = useAtom(uploadsAtom);
  const [problem, setProblem] = useState<string | null>(null);
  const { uploadImage } = useImageUpload({ onError: setProblem });

  const waitFor = (upload: string | undefined) =>
    setUploads((current) => ({ ...current, [organizationId]: upload }));

  const add = async (picked: File[]) => {
    const upload = crypto.randomUUID();
    setProblem(null);
    waitFor(upload);
    const uploaded = await Promise.all(picked.map(uploadImage));
    const isForThisIdea = store.get(uploadsAtom)[organizationId] === upload;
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
