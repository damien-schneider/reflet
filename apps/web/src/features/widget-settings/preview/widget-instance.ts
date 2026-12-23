import type { DraftTab } from "@/features/widget-settings/lib/widget-draft";

export interface WidgetInstance {
  destroy: () => void;
  open: () => unknown;
}

/** The feedback widget opens on a tab when one is named. */
interface FeedbackWidgetInstance extends WidgetInstance {
  open: (tab?: DraftTab) => unknown;
}

interface FeedbackScriptConfig {
  features: { changelog: boolean; roadmap: boolean; surveys: boolean };
  position: "bottom-left" | "bottom-right";
  publicKey: string;
  theme: "auto";
}

declare global {
  interface Window {
    __refletFeedbackWidgetInstance?: FeedbackWidgetInstance;
    __refletWidgetInstance?: WidgetInstance;
    /** Read by reflet-feedback.v1.js when it loads. */
    RefletFeedbackConfig?: FeedbackScriptConfig;
  }
}
