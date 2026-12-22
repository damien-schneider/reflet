import { useCallback } from "react";
import type { Annotation, ScreenshotDraft } from "../../../types";
import type { CaptureRequest } from "./use-screenshot-capture";
import { useScreenshotCapture } from "./use-screenshot-capture";
import { useScreenshotList } from "./use-screenshot-list";

/** An automatic screenshot follows the page until the reporter draws on it, picks an element or adds another one. */
export function canRefreshAutomatically(
  screenshots: ScreenshotDraft[],
  pendingCapture: CaptureRequest | null
): boolean {
  const firstCapture = pendingCapture ?? screenshots[0];
  return (
    screenshots.length <= 1 &&
    firstCapture?.source === "automatic" &&
    (screenshots[0]?.annotations.length ?? 0) === 0 &&
    !screenshots.some((draft) => draft.selection)
  );
}

export function useScreenshotDrafts(
  captureFailed: string,
  onError: (error: string | null) => void
) {
  const {
    activeId,
    clearScreenshots,
    ownedDrafts,
    removeScreenshot,
    screenshots,
    selectScreenshot,
    setScreenshots,
    storeScreenshot,
  } = useScreenshotList();
  const { captureRequest, ...capture } = useScreenshotCapture({
    captureFailed,
    onError,
    ownedDrafts,
    storeScreenshot,
  });
  const { cancelPendingCapture, pendingCapture } = capture;
  const edits = useScreenshotEdits({ activeId, setScreenshots });

  const removeCapture = useCallback(
    (id: string) => {
      if (captureRequest.current?.id === id) {
        cancelPendingCapture();
      }
      removeScreenshot(id);
    },
    [cancelPendingCapture, captureRequest, removeScreenshot]
  );

  const resetScreenshots = useCallback(() => {
    cancelPendingCapture();
    clearScreenshots();
  }, [cancelPendingCapture, clearScreenshots]);

  return {
    ...capture,
    ...edits,
    activeScreenshot:
      screenshots.find(({ id }) => id === activeId) ??
      screenshots.at(-1) ??
      null,
    canRefreshAutomatically: canRefreshAutomatically(
      screenshots,
      pendingCapture
    ),
    removeCapture,
    resetScreenshots,
    screenshots,
    selectScreenshot,
    storeScreenshot,
  };
}

function useScreenshotEdits({
  activeId,
  setScreenshots,
}: {
  activeId: string | null;
  setScreenshots: ReturnType<typeof useScreenshotList>["setScreenshots"];
}) {
  const setAnnotations = useCallback(
    (annotations: Annotation[]) => {
      setScreenshots((previous) =>
        previous.map((item) =>
          item.id === activeId ? { ...item, annotations } : item
        )
      );
    },
    [activeId, setScreenshots]
  );

  const setSelectionComment = useCallback(
    (id: string, comment: string) => {
      setScreenshots((previous) =>
        previous.map((item) =>
          item.id === id && item.selection
            ? { ...item, selection: { ...item.selection, comment } }
            : item
        )
      );
    },
    [setScreenshots]
  );

  return { setAnnotations, setSelectionComment };
}
