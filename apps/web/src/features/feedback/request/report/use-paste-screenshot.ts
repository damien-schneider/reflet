"use client";

import { useEffect, useEffectEvent } from "react";

const isEditable = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  target.closest("input, textarea, [contenteditable='true']") !== null;

/** A picture pasted on the page, outside of any field, joins the request. */
export function usePasteScreenshot(onPicture: (file: File) => void): void {
  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    if (isEditable(event.target)) {
      return;
    }
    const pictures = Array.from(event.clipboardData?.files ?? []).filter(
      ({ type }) => type.startsWith("image/")
    );
    for (const picture of pictures) {
      onPicture(picture);
    }
  });
  useEffect(() => {
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, []);
}
