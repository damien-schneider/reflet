import { useCallback, useState } from "react";
import { useElementCapture } from "./screenshots/use-element-capture";
import { useScreenshotDrafts } from "./screenshots/use-screenshot-drafts";

/** Everything the reporter has put into the report so far, and the last error shown next to it. */
export function useReportDraft(captureFailed: string) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const gallery = useScreenshotDrafts(captureFailed, setError);
  const { cancelPendingCapture, resetScreenshots, storeScreenshot } = gallery;
  const { cancelElementCapture, captureElement, isElementCapturing } =
    useElementCapture({
      cancelPendingCapture,
      captureFailed,
      onError: setError,
      storeScreenshot,
    });

  const resetDraft = useCallback(() => {
    cancelElementCapture();
    resetScreenshots();
    setMessage("");
    setEmail("");
    setHoneypot("");
    setError(null);
  }, [cancelElementCapture, resetScreenshots]);

  const selections = gallery.screenshots.flatMap(({ selection }) =>
    selection ? [selection] : []
  );
  const firstElementNote = selections.find(({ comment }) => comment)?.comment;

  return {
    captureElement,
    email,
    error,
    gallery,
    honeypot,
    isCapturing: gallery.pendingCapture !== null || isElementCapturing,
    message,
    /** What is sent as the body: a note on a picked element stands in for an empty message. */
    reportedMessage: message.trim() || firstElementNote || "",
    resetDraft,
    selections,
    setEmail,
    setError,
    setHoneypot,
    setMessage,
  };
}

export type ReportDraft = ReturnType<typeof useReportDraft>;
