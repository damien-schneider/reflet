import { useCallback, useEffect, useRef, useState } from "react";
import { releaseCapture } from "../../../core/capture";
import type { ScreenshotDraft } from "../../../types";

function releaseDraft(draft: ScreenshotDraft | undefined): void {
  releaseCapture(draft?.image);
}

function withScreenshot(
  screenshots: ScreenshotDraft[],
  screenshot: ScreenshotDraft
): ScreenshotDraft[] {
  const replacing = screenshots.some(({ id }) => id === screenshot.id);
  return replacing
    ? screenshots.map((item) => (item.id === screenshot.id ? screenshot : item))
    : [...screenshots, screenshot];
}

/** The screenshots attached to the report. Each image is an object URL, released as soon as its draft leaves the list. */
export function useScreenshotList() {
  const [screenshots, setScreenshots] = useState<ScreenshotDraft[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const ownedDrafts = useRef(new Map<string, ScreenshotDraft>());

  useEffect(() => {
    const drafts = ownedDrafts.current;
    return () => {
      for (const draft of drafts.values()) {
        releaseDraft(draft);
      }
      drafts.clear();
    };
  }, []);

  const storeScreenshot = useCallback((screenshot: ScreenshotDraft) => {
    releaseDraft(ownedDrafts.current.get(screenshot.id));
    ownedDrafts.current.set(screenshot.id, screenshot);
    setScreenshots((previous) => withScreenshot(previous, screenshot));
    setActiveId(screenshot.id);
  }, []);

  const removeScreenshot = useCallback((id: string) => {
    releaseDraft(ownedDrafts.current.get(id));
    ownedDrafts.current.delete(id);
    setScreenshots((previous) => previous.filter((item) => item.id !== id));
    setActiveId((current) => (current === id ? null : current));
  }, []);

  const clearScreenshots = useCallback(() => {
    for (const draft of ownedDrafts.current.values()) {
      releaseDraft(draft);
    }
    ownedDrafts.current.clear();
    setScreenshots([]);
    setActiveId(null);
  }, []);

  return {
    activeId,
    clearScreenshots,
    ownedDrafts,
    removeScreenshot,
    screenshots,
    selectScreenshot: setActiveId,
    setScreenshots,
    storeScreenshot,
  };
}
