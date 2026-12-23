"use client";

import { useState } from "react";
import { useStoreFile } from "@/components/ui/tiptap/media/use-store-file";
import { convexErrorMessage } from "@/lib/convex-error-message";

type MediaType = "image" | "video";

const MAX_MB: Record<MediaType, number> = { image: 5, video: 50 };

export interface MediaUploadResult {
  type: MediaType;
  url: string;
}

interface UseMediaUploadOptions {
  /** Told in words a person can read. */
  onError?: (problem: string) => void;
  onSuccess?: (result: MediaUploadResult) => void;
}

const mediaType = (file: File): MediaType | null => {
  if (file.type.startsWith("image/")) {
    return "image";
  }
  return file.type.startsWith("video/") ? "video" : null;
};

/** Pictures and films inside a text. One at a time. */
export function useMediaUpload({
  onSuccess,
  onError,
}: UseMediaUploadOptions = {}) {
  const store = useStoreFile();
  const [uploading, setUploading] = useState<MediaType | null>(null);

  const uploadMedia = async (file: File): Promise<MediaUploadResult | null> => {
    const type = mediaType(file);
    if (type === null) {
      onError?.(
        "Choose an image (JPEG, PNG, GIF, or WebP) or a video (MP4, WebM, or MOV)."
      );
      return null;
    }
    if (file.size > MAX_MB[type] * 1024 * 1024) {
      onError?.(`The ${type} must be smaller than ${MAX_MB[type]} MB.`);
      return null;
    }
    setUploading(type);
    try {
      const result = { type, url: (await store(file)).url };
      setUploading(null);
      onSuccess?.(result);
      return result;
    } catch (error) {
      setUploading(null);
      onError?.(
        convexErrorMessage(error, `Couldn’t upload the ${type}. Try again.`)
      );
      return null;
    }
  };

  return {
    isUploading: uploading !== null,
    uploadMedia,
    uploadProgress: uploading && `Uploading ${uploading}…`,
  };
}
