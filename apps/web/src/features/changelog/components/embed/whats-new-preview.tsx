"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { useEffect } from "react";
import { scriptAttributes } from "@/features/changelog/lib/embed/embed-code";
import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";
import {
  forgetReadNotes,
  PREVIEW_KEY,
} from "@/features/widget-settings/preview/preview-key";
import { ScriptWidget } from "@/features/widget-settings/preview/script-widget";
import type { WidgetInstance } from "@/features/widget-settings/preview/widget-instance";

declare global {
  interface Window {
    __refletChangelogWidgetInstance?: WidgetInstance;
  }
}

/** The card shows itself. The others open the way they do for a visitor. */
const findInstance = (mode: WidgetLook["mode"]): WidgetInstance | undefined => {
  const instance = window.__refletChangelogWidgetInstance;
  return instance && mode === "card"
    ? { destroy: () => instance.destroy(), open: () => undefined }
    : instance;
};

/** The What’s new widget on a customer’s page, where everything is still new. */
export function WhatsNewPreview({ look }: { look: WidgetLook }) {
  useEffect(() => forgetReadNotes, []);

  return (
    <>
      {look.mode === "trigger" ? (
        <div className="bg-background absolute end-6 top-4 flex w-40 justify-end">
          <Button data-reflet-changelog variant="surface">
            What’s new
            <span data-reflet-changelog-badge />
          </Button>
        </div>
      ) : null}
      <ScriptWidget
        attributes={scriptAttributes(look, PREVIEW_KEY)}
        findInstance={() => findInstance(look.mode)}
        onBeforeLoad={forgetReadNotes}
        src="/widget/reflet-changelog.v1.js"
      />
    </>
  );
}
