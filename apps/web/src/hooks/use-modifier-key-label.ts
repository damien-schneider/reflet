"use client";

import { useBrowserValue } from "@/hooks/use-browser-value";

const APPLE_PLATFORM = /mac|iphone|ipad/i;

export function useModifierKeyLabel(): string {
  return useBrowserValue(
    () => (APPLE_PLATFORM.test(navigator.userAgent) ? "⌘" : "Ctrl"),
    "⌘"
  );
}
