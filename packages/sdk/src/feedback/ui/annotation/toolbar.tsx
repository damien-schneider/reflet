import type {
  Annotation,
  AnnotationTool,
  FeedbackWidgetLabels,
} from "../../types";
import {
  ArrowIcon,
  EraserIcon,
  EyeOffIcon,
  HighlightIcon,
  PencilIcon,
  SpotlightIcon,
  SquareIcon,
  TextIcon,
  UndoIcon,
} from "../icons";
import { ColorPicker } from "./color-picker";
import { ColorSwatches } from "./color-swatches";
import type { AnnotationColor } from "./color-value";

const TOOLS = [
  { Icon: SquareIcon, id: "rectangle", label: "Rectangle" },
  { Icon: ArrowIcon, id: "arrow", label: "Arrow" },
  { Icon: PencilIcon, id: "pen", label: "Draw" },
  { Icon: HighlightIcon, id: "highlight", label: "Highlight" },
  { Icon: SpotlightIcon, id: "spotlight", label: "Spotlight" },
  { Icon: TextIcon, id: "text", label: "Text" },
  { Icon: EyeOffIcon, id: "blur", label: "Hide" },
] as const;

export interface AnnotationEditor {
  annotations: Annotation[];
  onChange: (annotations: Annotation[]) => void;
}

interface Drawing {
  color: AnnotationColor;
  setColor: (color: AnnotationColor) => void;
  setTool: (tool: AnnotationTool) => void;
  tool: AnnotationTool;
}

/** Every tool in sight: the one that hides something private is no use behind a menu. */
export function AnnotationToolbar({
  drawing,
  editor,
  labels,
}: {
  drawing: Drawing;
  editor: AnnotationEditor;
  labels: FeedbackWidgetLabels;
}) {
  return (
    <div className="toolbar raised">
      <fieldset aria-label="Drawing tools" className="group">
        {TOOLS.map(({ Icon, id, label }) => (
          <button
            aria-label={label}
            aria-pressed={drawing.tool === id}
            className="tool"
            key={id}
            onClick={() => drawing.setTool(id)}
            title={label}
            type="button"
          >
            <Icon />
          </button>
        ))}
      </fieldset>
      <div className="group">
        <ColorSwatches onChange={drawing.setColor} selection={drawing.color} />
        <ColorPicker onChange={drawing.setColor} selection={drawing.color} />
        <HistoryButtons editor={editor} labels={labels} />
      </div>
    </div>
  );
}

function HistoryButtons({
  editor: { annotations, onChange },
  labels,
}: {
  editor: AnnotationEditor;
  labels: FeedbackWidgetLabels;
}) {
  const isEmpty = annotations.length === 0;
  return (
    <>
      <button
        aria-label={labels.undo}
        className="tool undo"
        disabled={isEmpty}
        onClick={() => onChange(annotations.slice(0, -1))}
        title={labels.undo}
        type="button"
      >
        <UndoIcon />
      </button>
      <button
        aria-label={labels.clearAnnotations}
        className="tool"
        disabled={isEmpty}
        onClick={() => onChange([])}
        title={labels.clearAnnotations}
        type="button"
      >
        <EraserIcon />
      </button>
    </>
  );
}
