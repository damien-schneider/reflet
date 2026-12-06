import type { ChangelogWidgetConfig } from "./types";
import { RefletChangelogWidget } from "./widget";

export type { ChangelogEntry, ChangelogWidgetConfig } from "./types";
// biome-ignore lint/performance/noBarrelFile: Widget needs clean export API
export { RefletChangelogWidget } from "./widget";

declare global {
  interface Window {
    __refletChangelogWidgetInstance?: RefletChangelogWidget;
    Reflet?: ((...args: unknown[]) => unknown) &
      Partial<ChangelogWidgetConfig> & {
        _changelogWidget?: RefletChangelogWidget;
      };
    RefletChangelog?: Partial<ChangelogWidgetConfig>;
    RefletChangelogWidget?: typeof RefletChangelogWidget;
  }
}

/**
 * Handle command-style API calls: window.Reflet('open_changelog')
 */
function handleCommand(
  command: string,
  widget: RefletChangelogWidget
): unknown {
  switch (command) {
    case "open_changelog":
      widget.open();
      return;
    case "close_changelog":
      widget.close();
      return;
    case "get_unread_changelog_count":
      return widget.getUnreadCount();
    case "mark_changelog_read":
      widget.markAsRead();
      return;
    default:
      return;
  }
}

/**
 * Register the command API on window.Reflet, extending it if it already exists
 */
function registerCommandApi(widget: RefletChangelogWidget): void {
  const existingReflet = window.Reflet;

  if (typeof existingReflet === "function") {
    // Feedback widget already registered a function-based Reflet
    // Wrap it to also handle changelog commands
    const originalFn = existingReflet;
    const wrappedFn = Object.assign(
      (...args: unknown[]) => {
        const command = args[0];
        if (typeof command === "string" && command.includes("changelog")) {
          return handleCommand(command, widget);
        }
        return originalFn(...args);
      },
      existingReflet,
      { _changelogWidget: widget }
    );
    window.Reflet = wrappedFn;
  } else {
    // No existing Reflet or it's a config object - create new function
    const refletFn = Object.assign(
      (...args: unknown[]) => {
        const command = args[0];
        if (typeof command === "string") {
          return handleCommand(command, widget);
        }
      },
      { _changelogWidget: widget }
    );
    window.Reflet = refletFn;
  }
}

function isValidMode(
  value: string | null
): value is NonNullable<ChangelogWidgetConfig["mode"]> {
  return value === "card" || value === "popup" || value === "trigger";
}

function isValidPosition(
  value: string | null
): value is NonNullable<ChangelogWidgetConfig["position"]> {
  return value === "bottom-right" || value === "bottom-left";
}

function isValidTheme(
  value: string | null
): value is NonNullable<ChangelogWidgetConfig["theme"]> {
  return value === "light" || value === "dark" || value === "auto";
}

function parseMaxEntries(value: string | null): number | undefined {
  const parsed = Number(value);
  return value && Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

/**
 * Read the embed config from the script tag's data attributes
 */
function configFromScript(
  script: Element | null
): ChangelogWidgetConfig | null {
  const publicKey = script?.getAttribute("data-public-key");
  if (!(script && publicKey)) {
    return null;
  }
  const modeAttr = script.getAttribute("data-mode");
  const positionAttr = script.getAttribute("data-position");
  const themeAttr = script.getAttribute("data-theme");

  return {
    autoOpenForNew: script.getAttribute("data-auto-open") === "true",
    maxEntries: parseMaxEntries(script.getAttribute("data-max-entries")),
    mode: isValidMode(modeAttr) ? modeAttr : "card",
    position: isValidPosition(positionAttr) ? positionAttr : "bottom-right",
    primaryColor: script.getAttribute("data-color") ?? undefined,
    publicKey,
    theme: isValidTheme(themeAttr) ? themeAttr : "light",
    triggerSelector: script.getAttribute("data-trigger-selector") ?? undefined,
  };
}

/**
 * Initialize the widget from global config or script data attributes
 */
function initWidget(script: Element | null): void {
  const globalConfig = window.RefletChangelog;
  const config = globalConfig?.publicKey
    ? { ...globalConfig, publicKey: globalConfig.publicKey }
    : configFromScript(script);
  if (!config) {
    return;
  }

  const widget = new RefletChangelogWidget(config);
  window.__refletChangelogWidgetInstance = widget;
  registerCommandApi(widget);
  widget.init();
}

window.RefletChangelogWidget = RefletChangelogWidget;

// document.currentScript is only set while this file first runs, so read it now:
// a script in <head> initializes later, on DOMContentLoaded.
const embedScript = document.currentScript;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => initWidget(embedScript));
} else {
  initWidget(embedScript);
}
