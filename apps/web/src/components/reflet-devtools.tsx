"use client";

import { env } from "@reflet/env/web";
import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

/** In the root layout, a plain import would put the widget in every page. */
const RefletFeedback = dynamic(
  () => import("reflet-sdk/feedback").then((module) => module.RefletFeedback),
  { ssr: false }
);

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
