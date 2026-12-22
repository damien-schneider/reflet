"use client";

import { useEffect } from "react";

/**
 * Widgets take the focus when they open, and here they open after every edit.
 * While the reader is in the settings around this frame, focus stays there.
 */
export function useQuietFocus(): void {
  useEffect(() => {
    const realFocus = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function focus(options) {
      if (document.hasFocus()) {
        realFocus.call(this, options);
      }
    };
    return () => {
      HTMLElement.prototype.focus = realFocus;
    };
  }, []);
}
