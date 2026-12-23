import type { RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { captureViewport, releaseCapture } from "../../../core/capture";
import { collectPageContext } from "../../../core/page-context";
import type { ScreenshotDraft } from "../../../types";
import { SDK_VERSION } from "../../../types";

export interface CaptureRequest {
  id: string;
  source: ScreenshotDraft["source"];
}

/** Takes screenshots of the page one at a time: a newer request or a cancellation discards the capture in flight. */
export function useScreenshotCapture({
  captureFailed,
  onError,
  ownedDrafts,
  storeScreenshot,
}: {
  captureFailed: string;
  onError: (error: string | null) => void;
  ownedDrafts: RefObject<Map<string, ScreenshotDraft>>;
  storeScreenshot: (screenshot: ScreenshotDraft) => void;
}) {
  const [pendingCapture, setPendingCapture] = useState<CaptureRequest | null>(
    null
  );
  const captureRequest = useRef<CaptureRequest | null>(null);

  useEffect(
    () => () => {
      captureRequest.current = null;
    },
    []
  );

  const cancelPendingCapture = useCallback(() => {
    captureRequest.current = null;
    setPendingCapture(null);
  }, []);

  const takeScreenshot = useCallback(
    async (request: CaptureRequest) => {
      captureRequest.current = request;
      setPendingCapture(request);
      onError(null);
      const context = collectPageContext({ sdkVersion: SDK_VERSION });
      const image = await captureViewport().catch(() => null);
      if (captureRequest.current !== request) {
        releaseCapture(image);
        return;
      }
      cancelPendingCapture();
      if (!image) {
        onError(captureFailed);
        return;
      }
      storeScreenshot({ ...request, annotations: [], context, image });
    },
    [cancelPendingCapture, captureFailed, onError, storeScreenshot]
  );

  const triggers = useCaptureTriggers({
    captureRequest,
    ownedDrafts,
    takeScreenshot,
  });

  return { cancelPendingCapture, captureRequest, pendingCapture, ...triggers };
}

/** The three ways a capture starts: the reporter adds one, retakes one, or the page changed under the automatic one. */
function useCaptureTriggers({
  captureRequest,
  ownedDrafts,
  takeScreenshot,
}: {
  captureRequest: RefObject<CaptureRequest | null>;
  ownedDrafts: RefObject<Map<string, ScreenshotDraft>>;
  takeScreenshot: (request: CaptureRequest) => Promise<void>;
}) {
  const takeCapture = useCallback(() => {
    if (!captureRequest.current) {
      takeScreenshot({ id: crypto.randomUUID(), source: "manual" });
    }
  }, [captureRequest, takeScreenshot]);

  const refreshAutomatic = useCallback(() => {
    takeScreenshot({
      id:
        ownedDrafts.current.keys().next().value ??
        captureRequest.current?.id ??
        crypto.randomUUID(),
      source: "automatic",
    });
  }, [captureRequest, ownedDrafts, takeScreenshot]);

  const retakeCapture = useCallback(
    (id: string) => {
      if (!captureRequest.current && ownedDrafts.current.has(id)) {
        takeScreenshot({ id, source: "manual" });
      }
    },
    [captureRequest, ownedDrafts, takeScreenshot]
  );

  return { refreshAutomatic, retakeCapture, takeCapture };
}
