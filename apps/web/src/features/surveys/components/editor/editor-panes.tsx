"use client";

import type { ReactNode } from "react";

interface EditorPanesProps {
  canvas: ReactNode;
  hasCanvas: boolean;
  inspector: ReactNode;
  outline: ReactNode;
  preview: ReactNode;
}

/**
 * Side by side when there is room for the map. A smaller screen leaves the map
 * out and shows one thing at a time: the preview, the open step, or the steps.
 */
export function EditorPanes({
  canvas,
  hasCanvas,
  inspector,
  outline,
  preview,
}: EditorPanesProps) {
  if (!hasCanvas) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {preview ? (
          <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col overflow-y-auto p-4">
            {preview}
          </div>
        ) : (
          (inspector ?? outline)
        )}
      </div>
    );
  }
  return (
    <div className="flex min-h-0 flex-1">
      <div className="border-line flex w-64 shrink-0 flex-col border-e xl:w-70">
        {outline}
      </div>
      <div className="bg-well relative flex min-w-0 flex-1 flex-col">
        {canvas}
        {preview ? (
          <div className="absolute end-4 bottom-4 z-(--z-sticky) flex w-88 max-w-[calc(100%-2rem)]">
            {preview}
          </div>
        ) : null}
      </div>
      {inspector ? (
        <aside
          aria-label="Selected step"
          className="border-line flex w-88 shrink-0 flex-col border-s"
        >
          {inspector}
        </aside>
      ) : null}
    </div>
  );
}
