import { useEffect, useMemo } from "react";
import type { ChangelogEntry } from "./types";

interface ChangelogWidgetProps {
  autoOpenForNew?: boolean;
  locale?: string;
  maxEntries?: number;
  mode?: "card" | "popup" | "trigger";
  onClose?: () => void;
  onEntryClick?: (entry: ChangelogEntry) => void;
  onOpen?: () => void;
  /** Your setting in Settings → Widgets, unless you set one here. */
  position?: "bottom-right" | "bottom-left";
  primaryColor?: string;
  publicKey: string;
  theme?: "light" | "dark" | "auto";
  triggerSelector?: string;
}

interface WidgetInstance {
  close: () => void;
  destroy: () => void;
  getUnreadCount: () => number;
  init: () => Promise<void>;
  markAsRead: () => void;
  open: () => void;
}

declare global {
  interface Window {
    RefletChangelogWidget?: new (
      config: ChangelogWidgetProps
    ) => WidgetInstance;
  }
}

const WIDGET_SCRIPT_URL =
  "https://www.reflet.app/widget/reflet-changelog.v1.js";

/** Every widget on the page waits for the same script. It starts nothing itself: `data-manual` leaves that to us. */
function onWidgetScript(onLoad: () => void): () => void {
  const loading = document.querySelector('script[src*="reflet-changelog"]');
  const script = loading ?? document.createElement("script");
  script.addEventListener("load", onLoad);
  if (script instanceof HTMLScriptElement && !loading) {
    script.src = WIDGET_SCRIPT_URL;
    script.async = true;
    script.dataset.manual = "";
    document.head.append(script);
  }
  return () => script.removeEventListener("load", onLoad);
}

/** Runs the page's widget script, loading it when the page has none. */
function useWidgetInstance(config: ChangelogWidgetProps) {
  useEffect(() => {
    let widget: WidgetInstance | null = null;
    /** Async, so a widget that fails to start never takes the page's React tree down. */
    const start = async () => {
      if (window.RefletChangelogWidget) {
        widget = new window.RefletChangelogWidget(config);
        await widget.init();
      }
    };
    let stopWaiting: (() => void) | undefined;
    if (window.RefletChangelogWidget) {
      start();
    } else {
      stopWaiting = onWidgetScript(start);
    }
    return () => {
      stopWaiting?.();
      widget?.destroy();
    };
  }, [config]);
}

/**
 * React component that wraps the Reflet Changelog Widget.
 *
 * Dynamically loads and initializes a RefletChangelogWidget instance.
 *
 * @example
 * ```tsx
 * import { ChangelogWidget } from 'reflet-sdk/react';
 *
 * export function MyApp() {
 *   return <ChangelogWidget publicKey="fb_pub_xxx" mode="card" theme="auto" />;
 * }
 * ```
 */
export function ChangelogWidget({
  publicKey,
  mode = "card",
  position,
  theme = "light",
  primaryColor,
  maxEntries,
  triggerSelector,
  autoOpenForNew,
  locale,
  onOpen,
  onClose,
  onEntryClick,
}: ChangelogWidgetProps) {
  const config = useMemo(
    () => ({
      autoOpenForNew,
      locale,
      maxEntries,
      mode,
      onClose,
      onEntryClick,
      onOpen,
      position,
      primaryColor,
      publicKey,
      theme,
      triggerSelector,
    }),
    [
      publicKey,
      mode,
      position,
      theme,
      primaryColor,
      maxEntries,
      triggerSelector,
      autoOpenForNew,
      locale,
      onOpen,
      onClose,
      onEntryClick,
    ]
  );
  useWidgetInstance(config);

  // This component doesn't render visible DOM - the widget manages its own Shadow DOM
  return null;
}
