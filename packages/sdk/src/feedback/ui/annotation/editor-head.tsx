import type { FeedbackWidgetLabels } from "../../types";
import { CameraIcon, CheckIcon } from "../icons";

/** Says what to do here, and holds the two ways out: keep the drawing, or take the picture again. */
export function EditorHead({
  hint,
  labels,
  onDone,
  onRetake,
}: {
  hint: string;
  labels: FeedbackWidgetLabels;
  onDone: () => void;
  onRetake?: () => void;
}) {
  return (
    <header className="editor-head">
      <div className="editor-title">
        <h2>{labels.drawTitle}</h2>
        <p>{hint}</p>
      </div>
      {onRetake && (
        <button className="button pill" onClick={onRetake} type="button">
          <CameraIcon />
          {labels.recapture}
        </button>
      )}
      <button className="button" onClick={onDone} type="button">
        <CheckIcon size={16} />
        {labels.done}
      </button>
    </header>
  );
}
