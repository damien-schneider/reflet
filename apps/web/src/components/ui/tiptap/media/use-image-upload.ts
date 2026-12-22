"use client";

import { useState } from "react";
import type { StoredFile } from "@/components/ui/tiptap/media/use-store-file";
import { useStoreFile } from "@/components/ui/tiptap/media/use-store-file";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const MAX_MB = 5;

const imageProblem = (file: File): string | null => {
  if (!file.type.startsWith("image/")) {
    return "Choose an image, such as a JPEG, PNG, GIF, or WebP file.";
  }
  return file.size > MAX_MB * 1024 * 1024
    ? `The image must be smaller than ${MAX_MB} MB.`
    : null;
};

interface UseImageUploadOptions {
  /** Told in words a person can read. */
  onError?: (problem: string) => void;
  onSuccess?: (url: string) => void;
}

export function useImageUpload({
  onSuccess,
  onError,
}: UseImageUploadOptions = {}) {
  const store = useStoreFile();
  const [isUploading, setIsUploading] = useState(false);

  const uploadFile = async (file: File): Promise<StoredFile | null> => {
    const problem = imageProblem(file);
    if (problem) {
      onError?.(problem);
      return null;
    }
    try {
      const stored = await withPending(setIsUploading, () => store(file));
      onSuccess?.(stored.url);
      return stored;
    } catch (error) {
      onError?.(
        convexErrorMessage(error, "Couldn’t upload the image. Try again.")
      );
      return null;
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const stored = await uploadFile(file);
    return stored?.url ?? null;
  };

  return { isUploading, uploadFile, uploadImage };
}
