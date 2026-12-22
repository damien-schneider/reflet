import { useState } from "react";
import { normalizeRect } from "../../../core/annotations";
import type { Annotation, Point } from "../../../types";
import type { TextDraft } from "./text-editor";

const NEW_TEXT_FONT_SIZE = 18;
const LINE_HEIGHT = 1.4;

function containsPoint(annotation: Annotation, point: Point) {
  const bounds = normalizeRect(annotation.start, annotation.end);
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}

/** Only the box is stored: editing a text again reads its size back from the height of its lines. */
function fontSizeOf(text: Annotation): number {
  const lineCount = text.text?.split("\n").length ?? 1;
  return (text.end.y - text.start.y) / lineCount / LINE_HEIGHT;
}

interface TextRuler {
  font: string;
  measureText: (text: string) => { width: number };
}

/** The annotation with its new text and a box that fits it. */
export function writtenAnnotation(
  context: TextRuler,
  { annotation, fontSize }: Pick<TextDraft, "annotation" | "fontSize">,
  text: string
): Annotation {
  context.font = `${fontSize}px ui-sans-serif, system-ui, sans-serif`;
  const lines = text.split("\n");
  const width = Math.max(
    ...lines.map((line) => context.measureText(line).width)
  );
  return {
    ...annotation,
    end: {
      x: annotation.start.x + width,
      y: annotation.start.y + lines.length * fontSize * LINE_HEIGHT,
    },
    text,
  };
}

export function useTextAnnotation(options: {
  annotations: Annotation[];
  color: string;
  onChange: (annotations: Annotation[]) => void;
}) {
  const [textDraft, setTextDraft] = useState<TextDraft | null>(null);

  const beginText = (canvas: HTMLCanvasElement, point: Point) => {
    const bounds = canvas.getBoundingClientRect();
    const existing = [...options.annotations]
      .reverse()
      .find((item) => item.tool === "text" && containsPoint(item, point));
    const annotation =
      existing ??
      ({
        color: options.color,
        end: point,
        id: crypto.randomUUID(),
        start: point,
        tool: "text",
      } satisfies Annotation);
    const fontSize = existing
      ? fontSizeOf(existing)
      : (NEW_TEXT_FONT_SIZE * canvas.width) / bounds.width;
    setTextDraft({
      annotation,
      fontSize,
      position: {
        x: bounds.x + (annotation.start.x / canvas.width) * bounds.width,
        y: bounds.y + (annotation.start.y / canvas.height) * bounds.height,
      },
    });
  };

  const commitText = (canvas: HTMLCanvasElement, text: string) => {
    const context = canvas.getContext("2d");
    if (!(textDraft && context)) {
      return;
    }
    const value = text.trim();
    const remaining = options.annotations.filter(
      ({ id }) => id !== textDraft.annotation.id
    );
    if (value) {
      remaining.push(writtenAnnotation(context, textDraft, value));
    }
    options.onChange(remaining);
    setTextDraft(null);
  };

  return {
    beginText,
    cancelText: () => setTextDraft(null),
    commitText,
    textDraft,
  };
}
