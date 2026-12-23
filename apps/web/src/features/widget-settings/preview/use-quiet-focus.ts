"use client";

import { useEffect } from "react";

/** Focuses what it is called on, but only for a reader who is in this frame. */
const focusInFrame = (realFocus: HTMLElement["focus"]) =>
  function focus(this: HTMLElement, options?: FocusOptions) {
    if (document.hasFocus()) {
      realFocus.call(this, options);
    }
  };

/**
 * Widgets take the focus when they open, and here they open after every edit.
 * While the reader is in the settings around this frame, focus stays there.
 */
export function useQuietFocus(): void {
  useEffect(() => {
    const realFocus = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = focusInFrame(realFocus);
    return () => {
      HTMLElement.prototype.focus = realFocus;
    };
  }, []);
}
