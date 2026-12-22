"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { postFile } from "@/lib/post-file";

export interface StoredFile {
  storageId: Id<"_storage">;
  url: string;
}

/** Puts a file in the storage and says where it is. Rejects if it can’t. */
export function useStoreFile() {
  const generateUploadUrl = useMutation(api.storage.generateUploadUrl);
  const getStorageUrl = useMutation(api.storage.getStorageUrl);

  return async (file: File): Promise<StoredFile> => {
    const storageId = await postFile(await generateUploadUrl(), file);
    const url = await getStorageUrl({ storageId });
    if (!url) {
      throw new Error("The stored file has no address");
    }
    return { storageId, url };
  };
}
