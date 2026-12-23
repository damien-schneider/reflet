import type { WidgetKind } from "@reflet/widget-core/dom/corners";
import { shareCorners } from "@reflet/widget-core/dom/corners";
import { useEffect } from "react";

/** Makes room for the other Reflet widgets of the page, script or SDK. */
export function useSharedCorner(
  shadowRoot: ShadowRoot | null,
  kind: WidgetKind
): void {
  useEffect(() => {
    const host = shadowRoot?.host;
    if (!(shadowRoot && host instanceof HTMLElement)) {
      return;
    }
    return shareCorners({ host, kind, root: shadowRoot });
  }, [shadowRoot, kind]);
}
