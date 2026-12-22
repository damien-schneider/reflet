import { useEffect, useRef, useState } from "react";
import type { FeedbackWidgetLabels } from "../../types";
import { isApplePlatform } from "../keyboard";
import { onViewportChange, visibleViewport } from "../visible-viewport";
import type { NoteActions } from "./picker-note";
import { AimedElementName, PickerNote } from "./picker-note";
import { labelTop } from "./picker-placement";
import { useElementAim } from "./use-element-aim";

export function ElementPicker({
  copy,
  inspect,
  labels,
  onCancel,
  onPick,
}: NoteActions & { labels: FeedbackWidgetLabels; onCancel: () => void }) {
  const pickerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(visibleViewport);
  useEffect(() => onViewportChange(() => setView(visibleViewport())), []);

  const { pinned, target, unpin } = useElementAim({
    onCancel,
    onCopy: copy?.onCopy,
    onInspect: inspect?.onInspect,
    pickerRef,
  });
  const rect = (pinned ?? target)?.rect;

  return (
    <div className="picker" ref={pickerRef}>
      {rect && (
        <div
          className="picker-box"
          data-pinned={pinned !== null}
          style={{
            height: rect.height,
            translate: `${rect.left}px ${rect.top}px`,
            width: rect.width,
          }}
        />
      )}
      {rect && target && !pinned && (
        <div
          className="picker-label"
          style={{
            translate: `${Math.max(4, rect.left)}px ${labelTop(rect, view)}px`,
          }}
        >
          <AimedElementName aimed={target} />
        </div>
      )}

      {pinned ? (
        <PickerNote
          actions={{ copy, inspect, onPick }}
          labels={labels}
          onUnpin={unpin}
          pinned={pinned}
          view={view}
        />
      ) : (
        <PickerHint
          canCopy={copy !== undefined}
          canInspect={inspect !== undefined}
          labels={labels}
          onCancel={onCancel}
        />
      )}
    </div>
  );
}

function PickerHint({
  canCopy,
  canInspect,
  labels,
  onCancel,
}: {
  canCopy: boolean;
  canInspect: boolean;
  labels: FeedbackWidgetLabels;
  onCancel: () => void;
}) {
  return (
    <div className="picker-hint">
      <span className="picker-instruction">
        {labels.pickElementHint} <kbd>Tab</kbd>
        <kbd>Enter</kbd>
        {canInspect && <kbd>⇧ Click</kbd>}
        {canCopy && <kbd>{isApplePlatform() ? "⌘C" : "Ctrl C"}</kbd>}
        <kbd>Esc</kbd>
      </span>
      <button className="picker-cancel" onClick={onCancel} type="button">
        {labels.cancel}
      </button>
    </div>
  );
}
