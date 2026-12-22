"use client";

import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { WidgetDraft } from "@/features/widget-settings/lib/widget-draft";

/** The look of a portal before it is saved. */
export type PortalDraft = Pick<
  PublicOrganization,
  "hideBranding" | "logo" | "portal" | "primaryColor"
>;

/** What a settings page can show in a frame before it is saved. */
interface PreviewDrafts {
  portal: PortalDraft;
  widget: WidgetDraft;
}

interface PreviewSource<Draft> {
  getDraft: () => Draft | null;
  subscribe: (onChange: () => void) => () => void;
}

type PreviewSources = {
  [Kind in keyof PreviewDrafts]?: PreviewSource<PreviewDrafts[Kind]>;
};

declare global {
  interface Window {
    /** Set by a settings page for the pages it frames. */
    refletPreview?: PreviewSources;
  }
}

/** Lets the pages framed by this one draw a draft. Nothing leaves the browser. */
export function usePublishDraft<Kind extends keyof PreviewDrafts>(
  kind: Kind,
  draft: PreviewDrafts[Kind]
): void {
  const draftRef = useRef<PreviewDrafts[Kind] | null>(null);
  const listenersRef = useRef(new Set<() => void>());

  useEffect(() => {
    const listeners = listenersRef.current;
    const source: PreviewSource<PreviewDrafts[Kind]> = {
      getDraft: () => draftRef.current,
      subscribe: (onChange) => {
        listeners.add(onChange);
        return () => listeners.delete(onChange);
      },
    };
    window.refletPreview = { ...window.refletPreview, [kind]: source };
    return () => {
      window.refletPreview = { ...window.refletPreview, [kind]: undefined };
    };
  }, [kind]);

  useEffect(() => {
    draftRef.current = draft;
    for (const notify of listenersRef.current) {
      notify();
    }
  }, [draft]);
}

const findSources = (): PreviewSources => {
  if (typeof window === "undefined" || window.parent === window) {
    return {};
  }
  let sources: PreviewSources | undefined;
  try {
    sources = window.parent.refletPreview;
  } catch {
    // Another site's page cannot be read, and it has no draft for this one.
    sources = undefined;
  }
  return sources ?? {};
};

const ignoreChanges = () => () => undefined;

/** The draft of the settings page around this one, or null on its own. */
export function usePreviewDraft<Kind extends keyof PreviewDrafts>(
  kind: Kind
): PreviewDrafts[Kind] | null {
  const source = findSources()[kind];
  return useSyncExternalStore(
    source?.subscribe ?? ignoreChanges,
    () => source?.getDraft() ?? null,
    () => null
  );
}
