import type { PointerEvent } from "react";
import { useState } from "react";
import { isDegenerate } from "../../../core/annotations";
import type {
  Annotation,
  AnnotationTool,
  CapturedImage,
  Point,
} from "../../../types";
import { toImagePoint } from "./image-point";
import { useAnnotationCanvas } from "./use-annotation-canvas";

/** Draws on the capture with the pointer. The text tool only marks a spot; its text is typed in an editor. */
export function useDrawing({
  annotations,
  capture,
  onChange,
  onTextSpot,
  pen,
}: {
  annotations: Annotation[];
  capture: CapturedImage;
  onChange: (annotations: Annotation[]) => void;
  onTextSpot: (canvas: HTMLCanvasElement, point: Point) => void;
  pen: { color: string; tool: AnnotationTool };
}) {
  const { color, tool } = pen;
  const [draft, setDraft] = useState<Annotation | null>(null);
  const { canvasRef, hasError, isDecoded } = useAnnotationCanvas(
    capture,
    draft ? [...annotations, draft] : annotations
  );

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!(canvas && isDecoded) || event.button !== 0) {
      return;
    }
    const point = toImagePoint(canvas, event.clientX, event.clientY);
    if (tool === "text") {
      event.preventDefault();
      onTextSpot(canvas, point);
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    setDraft({
      color,
      end: point,
      id: crypto.randomUUID(),
      points: tool === "pen" ? [point] : undefined,
      start: point,
      tool,
    });
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!(canvas && draft)) {
      return;
    }
    const point = toImagePoint(canvas, event.clientX, event.clientY);
    setDraft(
      draft.tool === "pen"
        ? { ...draft, end: point, points: [...(draft.points ?? []), point] }
        : { ...draft, end: point }
    );
  };

  const onPointerUp = () => {
    if (!draft) {
      return;
    }
    if (!isDegenerate(draft)) {
      onChange([...annotations, draft]);
    }
    setDraft(null);
  };

  return {
    canvasProps: {
      onPointerCancel: () => setDraft(null),
      onPointerDown,
      onPointerMove,
      onPointerUp,
    },
    canvasRef,
    hasError,
  };
}
