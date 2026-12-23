import { accentStyle } from "@reflet/widget-core/theme/accent-style";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useHostVariables, useShadowRoot } from "../../shadow-root";
import { useSharedCorner } from "../../shared-corner";
import { WIDGET_MARKER } from "../core/capture";
import { WIDGET_STYLES } from "./styles";
import { stopClicksAtHost } from "./widget-events";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export type WidgetTheme = "auto" | "dark" | "light";

function useResolvedTheme(theme: WidgetTheme): "dark" | "light" {
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    if (theme !== "auto" || typeof window.matchMedia !== "function") {
      return;
    }

    const query = window.matchMedia(DARK_QUERY);
    setSystemDark(query.matches);

    const onChange = (event: MediaQueryListEvent) =>
      setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [theme]);

  if (theme === "auto") {
    return systemDark ? "dark" : "light";
  }
  return theme;
}

/** Hosts the widget out of reach of the page it runs on. */
export function ShadowPortal({
  children,
  offset,
  primaryColor,
  theme,
}: {
  children: ReactNode;
  offset: number;
  primaryColor?: string;
  theme: WidgetTheme;
}) {
  const resolvedTheme = useResolvedTheme(theme);
  const shadowRoot = useShadowRoot({
    attribute: WIDGET_MARKER,
    onCreate: stopClicksAtHost,
    styles: WIDGET_STYLES,
  });
  const variables = useMemo(
    () => ({
      "--rf-offset": `${offset}px`,
      ...accentStyle(resolvedTheme, primaryColor),
    }),
    [offset, primaryColor, resolvedTheme]
  );
  useHostVariables(shadowRoot, variables);
  useSharedCorner(shadowRoot, "feedback");
  useEffect(() => {
    shadowRoot?.host.setAttribute("data-theme", resolvedTheme);
  }, [shadowRoot, resolvedTheme]);

  if (!shadowRoot) {
    return null;
  }

  return createPortal(children, shadowRoot);
}
