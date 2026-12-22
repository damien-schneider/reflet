import { useCallback, useEffect, useRef, useState } from "react";
import type { ElementSelection } from "../../../../types";
import { captureViewport, releaseCapture } from "../../../core/capture";
import { highlightFor } from "../../../core/element-capture";
import {
  buildElementSelection,
  MAX_SELECTION_COMMENT_LENGTH,
} from "../../../core/element-selector";
import { collectPageContext } from "../../../core/page-context";
import type { ScreenshotDraft } from "../../../types";
import { SDK_VERSION } from "../../../types";

function selectionWithNote(element: Element, note: string): ElementSelection {
  const selection = buildElementSelection(element);
  return note
    ? { ...selection, comment: note.slice(0, MAX_SELECTION_COMMENT_LENGTH) }
    : selection;
}

/** Turns a picked element into a screenshot with that element highlighted. Only the latest pick is kept. */
export function useElementCapture({
  cancelPendingCapture,
  captureFailed,
  onError,
  storeScreenshot,
}: {
  cancelPendingCapture: () => void;
  captureFailed: string;
  onError: (error: string | null) => void;
  storeScreenshot: (screenshot: ScreenshotDraft) => void;
}) {
  const [isElementCapturing, setIsElementCapturing] = useState(false);
  const pickRef = useRef(0);

  useEffect(
    () => () => {
      pickRef.current++;
    },
    []
  );

  const cancelElementCapture = useCallback(() => {
    pickRef.current++;
    setIsElementCapturing(false);
  }, []);

  const captureElement = useCallback(
    async (element: Element, note = "") => {
      cancelPendingCapture();
      setIsElementCapturing(true);
      const picked = selectionWithNote(element, note);

      const pick = ++pickRef.current;
      const context = collectPageContext({ sdkVersion: SDK_VERSION });
      const fresh = await captureViewport().catch(() => null);

      if (pickRef.current !== pick) {
        releaseCapture(fresh);
        return;
      }

      setIsElementCapturing(false);
      if (!fresh) {
        onError(captureFailed);
        return;
      }
      storeScreenshot({
        annotations: [highlightFor(picked, fresh)],
        context,
        id: crypto.randomUUID(),
        image: fresh,
        selectedNode: element,
        selection: picked,
        source: "manual",
      });
    },
    [cancelPendingCapture, captureFailed, onError, storeScreenshot]
  );

  return { cancelElementCapture, captureElement, isElementCapturing };
}
