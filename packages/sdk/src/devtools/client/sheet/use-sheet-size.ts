import type { KeyboardEvent, PointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import {
  onViewportChange,
  visibleViewport,
} from "../../../feedback/ui/visible-viewport";
import type { ResizeAxis, ResizeDelta, SheetSize } from "./sheet-size";
import { DEFAULT_WIDTH, fitted, resized } from "./sheet-size";

const SIZE_KEY = "reflet-devtools-sheet-size";
const KEYBOARD_STEP = 24;
const ARROW_DELTAS: Record<string, ResizeDelta> = {
  ArrowDown: { dx: 0, dy: KEYBOARD_STEP },
  ArrowLeft: { dx: -KEYBOARD_STEP, dy: 0 },
  ArrowRight: { dx: KEYBOARD_STEP, dy: 0 },
  ArrowUp: { dx: 0, dy: -KEYBOARD_STEP },
};

type Resize = (axis: ResizeAxis, from: SheetSize, delta: ResizeDelta) => void;

function readStoredSize(): SheetSize {
  const fallback = { height: null, width: DEFAULT_WIDTH };
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(SIZE_KEY) ?? "null"
    );
    if (
      typeof stored === "object" &&
      stored !== null &&
      "width" in stored &&
      typeof stored.width === "number" &&
      "height" in stored &&
      (stored.height === null || typeof stored.height === "number")
    ) {
      return { height: stored.height, width: stored.width };
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function useStoredSize() {
  const [preference, setPreference] = useState(readStoredSize);
  useEffect(() => {
    try {
      localStorage.setItem(SIZE_KEY, JSON.stringify(preference));
    } catch {
      // Blocked storage only costs the size on the next reload.
    }
  }, [preference]);
  return { preference, setPreference };
}

/** Pointer handlers that resize from the size the sheet had when the drag began. */
function useDragToResize(size: SheetSize, resize: Resize) {
  const drag = useRef<{
    axis: ResizeAxis;
    size: SheetSize;
    x: number;
    y: number;
  } | null>(null);

  return (axis: ResizeAxis) => ({
    onLostPointerCapture: () => {
      drag.current = null;
    },
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) {
        return;
      }
      const sheet = event.currentTarget.parentElement?.getBoundingClientRect();
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {
        axis,
        size: { height: sheet?.height ?? size.height, width: size.width },
        x: event.clientX,
        y: event.clientY,
      };
    },
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
      const start = drag.current;
      if (start && event.currentTarget.hasPointerCapture(event.pointerId)) {
        resize(start.axis, start.size, {
          dx: event.clientX - start.x,
          dy: event.clientY - start.y,
        });
      }
    },
  });
}

export function useSheetSize(side: "left" | "right") {
  const { preference, setPreference } = useStoredSize();
  const [viewport, setViewport] = useState(visibleViewport);
  const size = fitted(preference, viewport);

  useEffect(() => onViewportChange(() => setViewport(visibleViewport())), []);

  const resize: Resize = (axis, from, delta) =>
    setPreference(resized(from, delta, { axis, side, viewport }));
  const dragProps = useDragToResize(size, resize);

  const handleProps = (axis: ResizeAxis) => ({
    ...dragProps(axis),
    onDoubleClick: () =>
      setPreference((current) => ({
        height: axis === "width" ? current.height : null,
        width: axis === "height" ? current.width : DEFAULT_WIDTH,
      })),
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      const delta = ARROW_DELTAS[event.key];
      if (!delta) {
        return;
      }
      event.preventDefault();
      const sheetHeight =
        event.currentTarget.parentElement?.getBoundingClientRect().height ??
        null;
      resize(
        axis,
        { height: size.height ?? sheetHeight, width: size.width },
        delta
      );
    },
  });

  return { handleProps, size };
}
