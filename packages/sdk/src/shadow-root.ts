import { useEffect, useState } from "react";

interface ShadowHostOptions {
  /** Marks the host, for whoever has to tell our elements from the page's. */
  attribute: string;
  onCreate?: (host: HTMLElement) => void;
  styles: string;
}

/**
 * A shadow root at the end of the page: the app's CSS cannot reach what is in
 * it, and its CSS cannot reach the app. Direct DOM work is unavoidable here,
 * because React has no declarative way to create one. `options` are read once.
 */
export function useShadowRoot(options: ShadowHostOptions): ShadowRoot | null {
  const [{ attribute, onCreate, styles }] = useState(options);
  const [shadowRoot, setShadowRoot] = useState<ShadowRoot | null>(null);

  useEffect(() => {
    const host = document.createElement("div");
    host.setAttribute(attribute, "");
    onCreate?.(host);
    const root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles;
    root.append(style);
    document.body.append(host);
    setShadowRoot(root);
    return () => host.remove();
  }, [attribute, onCreate, styles]);

  return shadowRoot;
}

/** Sets variables on the host for as long as they apply. Memoize `variables`. */
export function useHostVariables(
  shadowRoot: ShadowRoot | null,
  variables: Record<string, string>
): void {
  useEffect(() => {
    const host = shadowRoot?.host;
    if (!(host instanceof HTMLElement)) {
      return;
    }
    const entries = Object.entries(variables);
    for (const [name, value] of entries) {
      host.style.setProperty(name, value);
    }
    return () => {
      for (const [name] of entries) {
        host.style.removeProperty(name);
      }
    };
  }, [shadowRoot, variables]);
}
