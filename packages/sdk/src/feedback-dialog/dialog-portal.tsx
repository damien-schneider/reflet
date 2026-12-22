import { accentStyle } from "@reflet/widget-core/theme/accent-style";
import type { WidgetTheme } from "@reflet/widget-core/theme/theme-css";
import type { ReactNode } from "react";
import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { DIALOG_CSS } from "../react-feedback-styles";
import { useHostVariables, useShadowRoot } from "../shadow-root";

const TYPING_EVENTS = ["keydown", "keypress", "keyup"] as const;

/** What is typed here is not a shortcut of the app behind the dialog. */
const keepTypingInside = (host: HTMLElement) => {
  for (const type of TYPING_EVENTS) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }
};

/** Hosts the dialog out of reach of the page's CSS. */
export function DialogPortal({
  children,
  primaryColor,
  theme,
}: {
  children: ReactNode;
  primaryColor?: string;
  theme: WidgetTheme;
}) {
  const shadowRoot = useShadowRoot({
    attribute: "data-reflet-feedback",
    onCreate: keepTypingInside,
    styles: DIALOG_CSS,
  });
  const accent = useMemo(
    () => accentStyle(theme, primaryColor),
    [primaryColor, theme]
  );
  useHostVariables(shadowRoot, accent);
  useEffect(() => {
    shadowRoot?.host.setAttribute("data-theme", theme);
  }, [shadowRoot, theme]);

  return shadowRoot ? createPortal(children, shadowRoot) : null;
}
