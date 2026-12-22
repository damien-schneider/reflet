import { useEffect, useMemo, useRef } from "react";
import type { ChangelogEntry } from "./types";

interface ChangelogWidgetProps {
  autoOpenForNew?: boolean;
  locale?: string;
  maxEntries?: number;
  mode?: "card" | "popup" | "trigger";
  onClose?: () => void;
  onEntryClick?: (entry: ChangelogEntry) => void;
  onOpen?: () => void;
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
  "https://cdn.reflet.app/widget/reflet-changelog.v1.js";

function loadWidgetScript(onLoad: () => void) {
  if (document.querySelector('script[src*="reflet-changelog"]')) {
    return;
  }
  const script = document.createElement("script");
  script.src = WIDGET_SCRIPT_URL;
  script.async = true;
  script.onload = onLoad;
  document.head.appendChild(script);
}

/** Runs the page's widget script, loading it from the CDN when the page has none. */
function useWidgetInstance(config: ChangelogWidgetProps) {
  const widgetRef = useRef<WidgetInstance | null>(null);

  useEffect(() => {
    /** Async, so a widget that fails to start never takes the page's React tree down. */
    const start = async () => {
      const WidgetClass = window.RefletChangelogWidget;
      if (WidgetClass) {
        const instance = new WidgetClass(config);
        widgetRef.current = instance;
        await instance.init();
      }
    };
    if (window.RefletChangelogWidget) {
      start();
    } else {
      loadWidgetScript(start);
    }

    return () => {
      widgetRef.current?.destroy();
      widgetRef.current = null;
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
  position = "bottom-right",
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
