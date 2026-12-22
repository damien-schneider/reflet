export interface WidgetInstance {
  destroy: () => void;
  open: () => unknown;
}

interface FeedbackScriptConfig {
  features: { changelog: boolean; roadmap: boolean; surveys: boolean };
  position: "bottom-left" | "bottom-right";
  publicKey: string;
  theme: "auto";
}

declare global {
  interface Window {
    __refletFeedbackWidgetInstance?: WidgetInstance;
    __refletWidgetInstance?: WidgetInstance;
    /** Read by reflet-feedback.v1.js when it loads. */
    RefletFeedbackConfig?: FeedbackScriptConfig;
  }
}
