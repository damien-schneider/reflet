"use client";

import { useEffect, useEffectEvent } from "react";
import type { WidgetInstance } from "@/features/widget-settings/preview/widget-instance";

interface ScriptWidgetProps {
  attributes: Readonly<Record<`data-${string}`, string>>;
  /** Where the script leaves the widget it made. */
  findInstance: () => WidgetInstance | undefined;
  /** What the page sets before the script, like a customer's page does. */
  onBeforeLoad?: () => void;
  src: string;
}

/** A script cannot be called back: this settles after its tag is gone, too. */
const loadScript = (script: HTMLScriptElement): Promise<void> =>
  new Promise((resolve) => {
    script.addEventListener("load", () => resolve(), { once: true });
    document.body.append(script);
  });

/**
 * The tag a customer pastes, on this page. A new key loads it again: the
 * scripts read their settings once.
 */
export function ScriptWidget({
  attributes,
  findInstance,
  onBeforeLoad,
  src,
}: ScriptWidgetProps) {
  const createScript = useEffectEvent(() => {
    onBeforeLoad?.();
    const script = document.createElement("script");
    script.src = src;
    for (const [name, value] of Object.entries(attributes)) {
      script.setAttribute(name, value);
    }
    return script;
  });
  const readInstance = useEffectEvent(() => findInstance());

  useEffect(() => {
    let isRemoved = false;
    let instance: WidgetInstance | undefined;
    const script = createScript();
    loadScript(script).then(() => {
      instance = readInstance();
      if (isRemoved) {
        instance?.destroy();
        return;
      }
      instance?.open();
    });

    return () => {
      isRemoved = true;
      instance?.destroy();
      script.remove();
    };
  }, []);

  return null;
}
