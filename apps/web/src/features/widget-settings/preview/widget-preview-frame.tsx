"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { useDeferredValue } from "react";
import { usePreviewDraft } from "@/components/preview/preview-bridge";
import { WhatsNewPreview } from "@/features/changelog/components/embed/whats-new-preview";
import type { WidgetDraft } from "@/features/widget-settings/lib/widget-draft";
import {
  ReactWidgetPreview,
  ScriptWidgetPreview,
} from "@/features/widget-settings/preview/feedback-previews";
import { ScriptWidget } from "@/features/widget-settings/preview/script-widget";
import { usePreviewServer } from "@/features/widget-settings/preview/use-preview-server";
import { useQuietFocus } from "@/features/widget-settings/preview/use-quiet-focus";
import { useBrowserValue } from "@/hooks/use-browser-value";

/** The customer's page, reduced to the shape of one. */
function PageBehind() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6 p-6 opacity-70">
      <div className="flex items-center gap-3">
        <span className="bg-pill size-7 rounded-lg" />
        <span className="bg-pill h-3 w-24 rounded-full" />
        <span className="bg-hover ms-auto h-3 w-40 rounded-full" />
      </div>
      <div className="flex flex-col gap-3">
        <span className="bg-pill h-5 w-56 rounded-full" />
        <span className="bg-hover h-3 w-80 max-w-full rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <span className="bg-hover h-36 rounded-2xl" />
        <span className="bg-hover h-36 rounded-2xl" />
      </div>
      <span className="bg-hover h-60 rounded-2xl" />
    </div>
  );
}

function WidgetOnPage({ draft }: { draft: WidgetDraft }) {
  // Every setting is part of the key: the widgets read theirs once.
  const key = JSON.stringify(draft);
  if (draft.kind === "chat") {
    return (
      <ScriptWidget
        attributes={{ "data-widget-id": draft.chat.widgetId }}
        findInstance={() => window.__refletWidgetInstance}
        key={key}
        src="/widget/reflet-widget.v1.js"
      />
    );
  }
  if (draft.kind === "changelog") {
    return <WhatsNewPreview key={key} look={draft.look} />;
  }
  if (!draft.config.enabled) {
    return null;
  }
  return draft.install === "react" ? (
    <ReactWidgetPreview draft={draft} key={key} />
  ) : (
    <ScriptWidgetPreview draft={draft} key={key} />
  );
}

/** The page inside the frame of the Widgets settings. */
export function WidgetPreviewFrame() {
  const draft = useDeferredValue(usePreviewDraft("widget"));
  usePreviewServer(draft);
  useQuietFocus();
  // In the settings the widget is on its way. Opened by hand, it never comes.
  const isOnItsOwn = useBrowserValue(() => window.parent === window, false);

  return (
    <main className="bg-background min-h-svh">
      <PageBehind />
      {draft ? <WidgetOnPage draft={draft} /> : null}
      {isOnItsOwn ? (
        <div className="flex justify-center p-6">
          <Text as="p" tone="muted">
            Previews of a widget open here, from Settings, Widgets.
          </Text>
        </div>
      ) : null}
    </main>
  );
}
