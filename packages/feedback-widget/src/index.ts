import type { WidgetConfig } from "./config";
import { RefletFeedbackWidget } from "./widget";

export type { WidgetConfig } from "./config";
export { RefletFeedbackWidget } from "./widget";

declare global {
  interface Window {
    __refletFeedbackWidgetInstance?: RefletFeedbackWidget;
    Reflet?: Partial<WidgetConfig>;
    RefletFeedbackConfig?: Partial<WidgetConfig>;
    RefletFeedbackWidget?: typeof RefletFeedbackWidget;
  }
}

const HOW_TO_START = `[Reflet] The feedback widget needs a public key:

  window.Reflet = { publicKey: "fb_pub_…" };`;

const oneOf = <T extends string>(
  value: string | null,
  allowed: readonly T[]
): T | undefined => allowed.find((option) => option === value);

/** The settings a customer writes on the script tag itself. */
const readScript = (script: Element | null): WidgetConfig | null => {
  const publicKey = script?.getAttribute("data-public-key");
  if (!(script && publicKey)) {
    return null;
  }
  return {
    mode: oneOf(script.getAttribute("data-mode"), [
      "floating",
      "inline",
      "portal",
    ]),
    position: oneOf(script.getAttribute("data-position"), [
      "bottom-right",
      "bottom-left",
    ]),
    primaryColor: script.getAttribute("data-color") ?? undefined,
    publicKey,
    targetId: script.getAttribute("data-target-id") ?? undefined,
    theme: oneOf(script.getAttribute("data-theme"), ["light", "dark", "auto"]),
  };
};

const readPage = (): WidgetConfig | null => {
  // The changelog script leaves a function called Reflet, without a key.
  for (const config of [window.Reflet, window.RefletFeedbackConfig]) {
    if (config?.publicKey) {
      return { ...config, publicKey: config.publicKey };
    }
  }
  return null;
};

const start = (script: Element | null): void => {
  const config = readPage() ?? readScript(script);
  if (!config) {
    console.error(HOW_TO_START);
    return;
  }
  const widget = new RefletFeedbackWidget(config);
  window.__refletFeedbackWidgetInstance = widget;
  widget.init();
};

window.RefletFeedbackWidget = RefletFeedbackWidget;

// Only set while this file first runs. A script in <head> starts later.
const { currentScript } = document;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => start(currentScript));
} else {
  start(currentScript);
}
