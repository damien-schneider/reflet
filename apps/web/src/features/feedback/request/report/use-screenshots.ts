"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { postFile } from "@/lib/post-file";

export type Screenshot = FunctionReturnType<
  typeof api.feedback.screenshots.getByFeedback
>[number];

const FAILED = "Couldn’t add the screenshot. Try again.";
const MAX_BYTES = 10 * 1024 * 1024;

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
      const storageId = await postFile(await generateUrl({ feedbackId }), file);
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
        toast.error(
          convexErrorMessage(
            error,
            "Couldn’t delete the screenshot. Try again."
          )
        );
      }
    },
    screenshots,
  };
}

export type ScreenshotsState = ReturnType<typeof useScreenshots>;
