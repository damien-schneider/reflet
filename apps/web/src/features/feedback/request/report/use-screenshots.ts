"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { z } from "zod";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

export type Screenshot = FunctionReturnType<
  typeof api.feedback.screenshots.getByFeedback
>[number];

const uploadedSchema = z.object({
  storageId: z.custom<Id<"_storage">>((value) => typeof value === "string"),
});

const FAILED = "Couldn’t add the screenshot. Try again.";
const MAX_BYTES = 10 * 1024 * 1024;

const sendFile = async (url: string, file: File) => {
  const response = await fetch(url, {
    body: file,
    headers: { "Content-Type": file.type },
    method: "POST",
  });
  return uploadedSchema.parse(await response.json()).storageId;
};

/** The pictures on a request, and what the team may do to them. */
export function useScreenshots(feedbackId: RequestId) {
  const screenshots = useQuery(api.feedback.screenshots.getByFeedback, {
    feedbackId,
  });
  const generateUrl = useMutation(api.feedback.screenshots.generateUploadUrl);
  const save = useMutation(api.feedback.screenshots.saveScreenshot);
  const remove = useMutation(api.feedback.screenshots.deleteScreenshot);
  const [uploading, setUploading] = useState(0);

  const add = async (file: File, source: "paste" | "upload" = "upload") => {
    if (file.size > MAX_BYTES) {
      toast.error("Screenshots can be 10 MB at most.");
      return;
    }
    setUploading((count) => count + 1);
    try {
      const storageId = await sendFile(await generateUrl(), file);
      await save({
        captureSource: source,
        feedbackId,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
        storageId,
      });
    } catch (error) {
      toast.error(convexErrorMessage(error, FAILED));
    }
    setUploading((count) => count - 1);
  };

  return {
    add,
    isUploading: uploading > 0,
    remove: async ({ _id }: Pick<Screenshot, "_id">) => {
      try {
        await remove({ screenshotId: _id });
      } catch (error) {
        toast.error(convexErrorMessage(error, "Couldn’t delete it."));
      }
    },
    screenshots,
  };
}

export type ScreenshotsState = ReturnType<typeof useScreenshots>;
