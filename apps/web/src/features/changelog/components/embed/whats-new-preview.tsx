"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { useEffect } from "react";
import { scriptAttributes } from "@/features/changelog/lib/embed/embed-code";
import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";
import { ScriptWidget } from "@/features/widget-settings/preview/script-widget";
import type { WidgetInstance } from "@/features/widget-settings/preview/widget-instance";

declare global {
  interface Window {
    __refletChangelogWidgetInstance?: WidgetInstance;
  }
}

const PREVIEW_KEY = "preview";
/** Where the widget remembers what this browser has read. */
const SEEN_KEY = `reflet_changelog_seen_${PREVIEW_KEY}`;

const forgetWhatWasRead = () => window.localStorage.removeItem(SEEN_KEY);

/** The card shows itself. The others open the way they do for a visitor. */
const findInstance = (mode: WidgetLook["mode"]): WidgetInstance | undefined => {
  const instance = window.__refletChangelogWidgetInstance;
  return instance && mode === "card"
    ? { destroy: () => instance.destroy(), open: () => undefined }
    : instance;
};

/** The What’s new widget on a customer’s page, where everything is still new. */
export function WhatsNewPreview({ look }: { look: WidgetLook }) {
  useEffect(() => forgetWhatWasRead, []);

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
        onBeforeLoad={forgetWhatWasRead}
        src="/widget/reflet-changelog.v1.js"
      />
    </>
  );
}
