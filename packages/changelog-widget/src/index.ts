import { registerCommands } from "./commands";
import type { ChangelogWidgetConfig } from "./types";
import { RefletChangelogWidget } from "./widget";

export type { ChangelogEntry, ChangelogWidgetConfig } from "./types";
export { RefletChangelogWidget } from "./widget";

declare global {
  interface Window {
    __refletChangelogWidgetInstance?: RefletChangelogWidget;
    RefletChangelog?: Partial<ChangelogWidgetConfig>;
    RefletChangelogWidget?: typeof RefletChangelogWidget;
  }
}

const HOW_TO_START = `[Reflet] The changelog widget needs a public key:

  window.RefletChangelog = { publicKey: "fb_pub_…" };`;

const oneOf = <T extends string>(
  value: string | null,
  allowed: readonly T[]
): T | undefined => allowed.find((option) => option === value);

const parseMaxEntries = (value: string | null): number | undefined => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

/** The settings a customer writes on the script tag itself. */
const readScript = (script: Element | null): ChangelogWidgetConfig | null => {
  const publicKey = script?.getAttribute("data-public-key");
  if (!(script && publicKey)) {
    return null;
  }
  return {
    autoOpenForNew: script.getAttribute("data-auto-open") === "true",
    maxEntries: parseMaxEntries(script.getAttribute("data-max-entries")),
    mode: oneOf(script.getAttribute("data-mode"), ["card", "popup", "trigger"]),
    position: oneOf(script.getAttribute("data-position"), [
      "bottom-right",
      "bottom-left",
    ]),
    primaryColor: script.getAttribute("data-color") ?? undefined,
    publicKey,
    theme: oneOf(script.getAttribute("data-theme"), ["light", "dark", "auto"]),
    triggerSelector: script.getAttribute("data-trigger-selector") ?? undefined,
  };
};

const start = (script: Element | null): void => {
  // `reflet-sdk` loads this file for the class alone and starts it itself.
  if (script?.hasAttribute("data-manual")) {
    return;
  }
  const page = window.RefletChangelog;
  const config = page?.publicKey
    ? { ...page, publicKey: page.publicKey }
    : readScript(script);
  if (!config) {
    console.error(HOW_TO_START);
    return;
  }
  const widget = new RefletChangelogWidget(config);
  window.__refletChangelogWidgetInstance = widget;
  registerCommands(widget);
  widget.init();
};

window.RefletChangelogWidget = RefletChangelogWidget;

// Only set while this file first runs. A script in <head> starts later.
const { currentScript } = document;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => start(currentScript));
} else {
  start(currentScript);
}
