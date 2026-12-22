"use client";

import { useEffect, useRef, useState } from "react";
import type { WidgetDraft } from "@/features/widget-settings/lib/widget-draft";
import { createPreviewServer } from "@/features/widget-settings/preview/preview-server";

const urlOf = (input: RequestInfo | URL): string =>
  input instanceof Request ? input.url : String(input);

/**
 * The widgets are the real ones, so they talk to the API. In this frame, and
 * only here, the draft answers instead. True once it does.
 */
export function usePreviewServer(draft: WidgetDraft | null): boolean {
  const draftRef = useRef(draft);
  const [isServing, setIsServing] = useState(false);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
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
    setIsServing(true);
    return () => {
      window.fetch = realFetch;
    };
  }, []);

  return isServing;
}
