import type {
  ComponentProps,
  KeyboardEvent,
  ReactNode,
  RefObject,
} from "react";
import { useEffect, useRef, useState } from "react";
import { MAX_SELECTION_COMMENT_LENGTH } from "../core/element-selector";
import type {
  AnnotationTool,
  CapturedImage,
  FeedbackWidgetLabels,
} from "../types";
import {
  annotationColorHex,
  DEFAULT_ANNOTATION_COLOR,
} from "./annotation/color-value";
import { useDrawing } from "./annotation/drawing/use-drawing";
import { EditorHead } from "./annotation/editor-head";
import { TextAnnotationEditor } from "./annotation/text/text-editor";
import { useTextAnnotation } from "./annotation/text/use-text-annotation";
import type { AnnotationEditor } from "./annotation/toolbar";
import { AnnotationToolbar } from "./annotation/toolbar";
import { useImageMorph } from "./annotation/use-image-morph";
import { TargetIcon } from "./icons";
import { matchesHotkey } from "./keyboard";

type ImageMorph = ReturnType<typeof useImageMorph>;

interface ElementNote {
  comment: string;
  onChange: (comment: string) => void;
}

export function Annotator({
  capture,
  labels,
  editor,
  note,
}: {
  capture: CapturedImage;
  labels: FeedbackWidgetLabels;
  editor: AnnotationEditor & {
    onDone: () => void;
    onRetake?: () => void;
    /** The thumbnail the picture grows out of, and shrinks back into. */
    trigger?: HTMLElement | null;
  };
  note?: ElementNote;
}) {
  const { annotations, onChange, onDone, onRetake } = editor;
  const morph = useImageMorph(editor.trigger, onDone);
  const [tool, setTool] = useState<AnnotationTool>("rectangle");
  const [color, setColor] = useState(DEFAULT_ANNOTATION_COLOR);
  const pen = { color: annotationColorHex(color), tool };
  const text = useTextAnnotation({ annotations, color: pen.color, onChange });
  const { canvasProps, canvasRef, hasError } = useDrawing({
    annotations,
    capture,
    onChange,
    onTextSpot: text.beginText,
    pen,
  });

  return (
    <AnnotatorDialog
      label={labels.drawTitle}
      morph={morph}
      onUndo={() => onChange(annotations.slice(0, -1))}
    >
      <EditorHead
        hint={tool === "blur" ? labels.hideHint : labels.annotateHint}
        labels={labels}
        onDone={() => morph.close()}
        onRetake={onRetake ? () => morph.close(onRetake) : undefined}
      />
      {hasError && (
        <p className="error" role="alert">
          {labels.captureFailed}
        </p>
      )}
      <EditedImage
        canvas={{ ...canvasProps, "data-tool": tool, ref: canvasRef }}
        capture={capture}
        morph={morph}
      />
      {text.textDraft && (
        <TextAnnotationEditor
          draft={text.textDraft}
          key={text.textDraft.annotation.id}
          onCancel={text.cancelText}
          onCommit={(value) => {
            if (canvasRef.current) {
              text.commitText(canvasRef.current, value);
            }
          }}
        />
      )}
      <AnnotationToolbar
        drawing={{ color, setColor, setTool, tool }}
        editor={{ annotations, onChange }}
        labels={labels}
      />
      {note && <ElementNoteField labels={labels} note={note} />}
    </AnnotatorDialog>
  );
}

/** In a text field the same keys undo what was typed. */
function asksToUndo(event: KeyboardEvent): boolean {
  return (
    matchesHotkey(event.nativeEvent, "mod+z") &&
    !(event.target instanceof HTMLTextAreaElement)
  );
}

function AnnotatorDialog({
  children,
  label,
  morph,
  onUndo,
}: {
  children: ReactNode;
  label: string;
  morph: ImageMorph;
  onUndo: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      aria-label={label}
      className="overlay"
      data-closing={morph.isClosing}
      data-opening={morph.isOpening}
      onCancel={(event) => {
        event.preventDefault();
        morph.close();
      }}
      onKeyDown={(event) => {
        if (asksToUndo(event)) {
          event.preventDefault();
          onUndo();
        }
      }}
      ref={dialogRef}
    >
      {children}
    </dialog>
  );
}

function EditedImage({
  canvas,
  capture,
  morph,
}: {
  canvas: ComponentProps<"canvas"> & {
    "data-tool": AnnotationTool;
    ref: RefObject<HTMLCanvasElement | null>;
  };
  capture: CapturedImage;
  morph: ImageMorph;
}) {
  return (
    <>
      <style>{`.editor-image { --rf-capture-ratio: ${capture.width / capture.height}; }`}</style>
      <div className="editor">
        <div className="editor-image" ref={morph.frameRef}>
          <div className="editor-visual" ref={morph.visualRef}>
            <img
              alt=""
              height={capture.height}
              src={capture.objectUrl}
              width={capture.width}
            />
            <canvas height={capture.height} width={capture.width} {...canvas} />
          </div>
        </div>
      </div>
    </>
  );
}

function ElementNoteField({
  labels,
  note,
}: {
  labels: FeedbackWidgetLabels;
  note: ElementNote;
}) {
  return (
    <div className="element-note raised">
      <TargetIcon />
      <textarea
        aria-label={labels.elementNote}
        maxLength={MAX_SELECTION_COMMENT_LENGTH}
        onChange={(event) => note.onChange(event.target.value)}
        placeholder={labels.elementNotePlaceholder}
        value={note.comment}
      />
    </div>
  );
}
