"use client";

import { useEffect } from "react";
import { RefletFeedback } from "reflet-sdk/feedback";
import type {
  DraftTab,
  WidgetDraft,
} from "@/features/widget-settings/lib/widget-draft";
import {
  forgetReadNotes,
  PREVIEW_KEY,
} from "@/features/widget-settings/preview/preview-key";
import { ScriptWidget } from "@/features/widget-settings/preview/script-widget";
import type { WidgetInstance } from "@/features/widget-settings/preview/widget-instance";

type FeedbackDraft = Extract<WidgetDraft, { kind: "feedback" }>;

const LAUNCHER_SELECTOR = "button.launcher";

/** Opens the widget the way a visitor does: with its own button. */
function usePressLauncher() {
  useEffect(() => {
    const timer = setInterval(() => {
      const launcher = [...document.body.children]
        .map((host) => host.shadowRoot?.querySelector(LAUNCHER_SELECTOR))
        .find((element) => element instanceof HTMLButtonElement);
      if (launcher) {
        launcher.click();
        clearInterval(timer);
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);
}

export function ReactWidgetPreview({ draft }: { draft: FeedbackDraft }) {
  const { allowScreenshots, label, position } = draft.config;
  usePressLauncher();
  return (
    <RefletFeedback
      captureOnOpen={allowScreenshots}
      devtools={false}
      labels={label ? { trigger: label } : undefined}
      position={position}
      primaryColor={draft.primaryColor}
      publicKey={PREVIEW_KEY}
      teamTools={false}
    />
  );
}

/** The widget of the script, which opens on the tab the settings are about. */
const findInstance = (tab?: DraftTab): WidgetInstance | undefined => {
  const instance = window.__refletFeedbackWidgetInstance;
  return (
    instance && {
      destroy: () => instance.destroy(),
      open: () => instance.open(tab),
    }
  );
};

export function ScriptWidgetPreview({ draft }: { draft: FeedbackDraft }) {
  const { position, showReleaseNotes, showRoadmap } = draft.config;
  return (
    <ScriptWidget
      attributes={{}}
      findInstance={() => findInstance(draft.tab)}
      onBeforeLoad={() => {
        // Every edit loads the widget again, and would find the notes read.
        forgetReadNotes();
        window.RefletFeedbackConfig = {
          features: {
            changelog: showReleaseNotes,
            roadmap: showRoadmap,
            surveys: false,
          },
          position,
          publicKey: PREVIEW_KEY,
          theme: "auto",
        };
      }}
      src="/widget/reflet-feedback.v1.js"
    />
  );
}
