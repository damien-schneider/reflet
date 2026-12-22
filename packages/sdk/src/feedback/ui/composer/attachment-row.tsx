import { useRef } from "react";
import { isSelectionAnnotation } from "../../core/element-capture";
import { labelForPeople } from "../../core/element-selector";
import type { FeedbackWidgetLabels, ScreenshotDraft } from "../../types";
import { ScreenshotPreview } from "../annotation/screenshot-preview";
import { CloseIcon, TargetIcon } from "../icons";
import { counted } from "../panel/counted";
import type { WidgetState } from "../use-widget-state";

function titleOf(
  { selection }: ScreenshotDraft,
  number: number,
  state: WidgetState
): string {
  const { labels } = state.settings;
  if (selection) {
    return labels.pointedAt.replace(
      "{element}",
      labelForPeople(selection.label)
    );
  }
  return state.screenshots.length === 1
    ? labels.retakeHint
    : `${labels.screenshot} ${number}`;
}

/** One picture of the page: the one taken on opening, one more, or the element somebody pointed at. */
export function AttachmentRow({
  draft,
  number,
  state,
}: {
  draft: ScreenshotDraft;
  number: number;
  state: WidgetState;
}) {
  const { labels } = state.settings;
  const previewRef = useRef<HTMLButtonElement>(null);
  const disabled = state.isEditingDisabled || state.isCapturing;
  const title = titleOf(draft, number, state);
  const openEditor = () => {
    if (previewRef.current) {
      state.annotateScreenshot(draft.id, previewRef.current);
    }
  };
  return (
    <fieldset
      aria-label={`${labels.screenshot} ${number}`}
      className="screenshot-attachment"
    >
      <button
        aria-label={`${labels.openScreenshot} ${number}`}
        className="screenshot-preview"
        disabled={disabled}
        onClick={openEditor}
        ref={previewRef}
        type="button"
      >
        <ScreenshotPreview
          annotations={draft.annotations}
          capture={draft.image}
        />
      </button>
      <div className="attachment-text">
        <span className="attachment-title" title={title}>
          {draft.selection && (
            <span className="selection-badge">
              <TargetIcon />
            </span>
          )}
          <span className="attachment-name">{title}</span>
        </span>
        <AttachmentNote
          draft={draft}
          isDisabled={disabled}
          onDraw={openEditor}
          state={state}
        />
      </div>
      {!state.hasPendingAttachments && (
        <button
          aria-label={labels.removeScreenshot}
          className="icon-btn"
          disabled={disabled}
          onClick={() => state.removeCapture(draft.id)}
          title={labels.removeScreenshot}
          type="button"
        >
          <CloseIcon />
        </button>
      )}
    </fieldset>
  );
}

function AttachmentNote({
  draft,
  isDisabled,
  onDraw,
  state,
}: {
  draft: ScreenshotDraft;
  isDisabled: boolean;
  onDraw: () => void;
  state: WidgetState;
}) {
  const { labels } = state.settings;
  if (state.pendingCapture?.id === draft.id) {
    return (
      <span className="attachment-note" role="status">
        {labels.capturing}
      </span>
    );
  }
  if (state.isPendingUpload(draft.id)) {
    return <span className="attachment-note">{labels.notUploaded}</span>;
  }
  if (draft.selection?.comment) {
    return (
      <span className="attachment-note truncate">
        {draft.selection.comment}
      </span>
    );
  }
  const marks = marksOn(draft, labels);
  if (marks) {
    return <span className="attachment-note annotation-count">{marks}</span>;
  }
  return (
    <button
      className="attachment-note annotate-action"
      disabled={isDisabled}
      onClick={onDraw}
      type="button"
    >
      {labels.drawTitle}
    </button>
  );
}

function marksOn(
  { annotations }: ScreenshotDraft,
  labels: FeedbackWidgetLabels
): string | null {
  const marks = annotations.filter(
    (annotation) => !isSelectionAnnotation(annotation)
  ).length;
  return marks > 0 ? counted(marks, labels.markDrawn, labels.marksDrawn) : null;
}
