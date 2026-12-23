"use client";

import { useLayoutEffect, useRef } from "react";
import type { WidgetDraft } from "@/features/widget-settings/lib/widget-draft";
import { createPreviewServer } from "@/features/widget-settings/preview/preview-server";

const urlOf = (input: RequestInfo | URL): string =>
  input instanceof Request ? input.url : String(input);

/**
 * The widgets are the real ones, so they talk to the API. In this frame, and
 * only here, the draft answers instead. Layout effects run before the effects
 * of the widgets inside, so their first request already finds it.
 */
export function usePreviewServer(draft: WidgetDraft | null): void {
  const draftRef = useRef(draft);

  useLayoutEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useLayoutEffect(() => {
    const realFetch = window.fetch;
    const answer = createPreviewServer();
    window.fetch = (input, init) => {
      const response = draftRef.current
        ? answer(draftRef.current, {
            body: typeof init?.body === "string" ? init.body : "",
            method: init?.method ?? "GET",
            url: urlOf(input),
          })
        : null;
      return response ? Promise.resolve(response) : realFetch(input, init);
    };
    return () => {
      window.fetch = realFetch;
    };
  }, []);
}
