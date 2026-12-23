import { ScrollArea } from "@base-ui/react/scroll-area";
import { useEffect, useRef } from "react";
import type { ScreenshotDraft } from "../../types";
import { CameraIcon } from "../icons";
import type { WidgetState } from "../use-widget-state";
import { AttachmentRow } from "./attachment-row";

/** The newest one is the one just added: it scrolls into view. */
function useScrollToNewest(count: number) {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = listRef.current;
    if (list && count > 0) {
      list.scrollTo?.({ top: list.scrollHeight });
    }
  }, [count]);
  return listRef;
}

export function Attachments({
  drafts,
  state,
}: {
  drafts?: ScreenshotDraft[];
  state: WidgetState;
}) {
  const { labels } = state.settings;
  const shown = drafts ?? state.screenshots;
  const isAdding =
    state.isCapturing &&
    !state.screenshots.some(({ id }) => id === state.pendingCapture?.id);
  const listRef = useScrollToNewest(shown.length + (isAdding ? 1 : 0));
  if (shown.length === 0 && !isAdding) {
    return null;
  }
  return (
    <ScrollArea.Root className="attachments">
      <ScrollArea.Viewport
        aria-label={labels.screenshot}
        className="attachment-list"
        ref={listRef}
        role="region"
      >
        <ScrollArea.Content className="attachment-list-content">
          {shown.map((draft) => (
            <AttachmentRow
              draft={draft}
              key={draft.id}
              number={state.screenshots.indexOf(draft) + 1}
              state={state}
            />
          ))}
          {isAdding && (
            <div className="screenshot-attachment" role="status">
              <span className="attachment-skeleton">
                <CameraIcon />
              </span>
              <span className="attachment-text">{labels.capturing}</span>
            </div>
          )}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar
        className="attachment-scrollbar"
        orientation="vertical"
      >
        <ScrollArea.Thumb className="attachment-scroll-thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
