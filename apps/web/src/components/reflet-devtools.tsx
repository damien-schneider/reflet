"use client";

import { env } from "@reflet/env/web";
import { useSyncExternalStore } from "react";
import { RefletFeedback } from "reflet-sdk/feedback";

const neverChanges = () => () => undefined;
const isFramed = () => window.parent !== window;

export function RefletDevtools() {
  // A page framed as a preview shows what customers see, without our own tools.
  const isInFrame = useSyncExternalStore(neverChanges, isFramed, () => true);
  if (isInFrame) {
    return null;
  }
  return (
    <RefletFeedback
      captureConsole={false}
      enabled={false}
      publicKey={env.NEXT_PUBLIC_REFLET_PUBLIC_KEY}
    />
  );
}
