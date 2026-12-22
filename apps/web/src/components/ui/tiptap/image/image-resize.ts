const MIN_WIDTH = 50;

/** Which way each corner pulls. */
const CORNERS = [
  { name: "top-left", x: -1, y: -1 },
  { name: "top-right", x: 1, y: -1 },
  { name: "bottom-left", x: -1, y: 1 },
  { name: "bottom-right", x: 1, y: 1 },
] as const;

type Corner = (typeof CORNERS)[number];

interface ResizeOptions {
  dom: HTMLElement;
  img: HTMLImageElement;
  onResized: (width: number) => void;
}

interface Drag {
  pointerX: number;
  pointerY: number;
  ratio: number;
  width: number;
}

const widthAt = (event: PointerEvent, drag: Drag, corner: Corner): number => {
  const across = (event.clientX - drag.pointerX) * corner.x;
  const down = (event.clientY - drag.pointerY) * corner.y;
  const change = Math.abs(across) > Math.abs(down) ? across : down * drag.ratio;
  return Math.max(MIN_WIDTH, drag.width + change);
};

function createHandle(corner: Corner, { dom, img, onResized }: ResizeOptions) {
  const handle = document.createElement("div");
  handle.classList.add("tiptap-resize-handle", corner.name);
  let drag: Drag | null = null;

  handle.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    // The handle keeps hearing the pointer wherever it goes.
    handle.setPointerCapture(event.pointerId);
    drag = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      ratio: img.offsetWidth / img.offsetHeight,
      width: img.offsetWidth,
    };
    dom.setAttribute("data-resizing", "true");
  });
  handle.addEventListener("pointermove", (event) => {
    if (drag) {
      img.style.width = `${widthAt(event, drag, corner)}px`;
    }
  });
  // Also comes after a cancelled touch.
  handle.addEventListener("lostpointercapture", () => {
    const hasChanged = drag !== null && img.offsetWidth !== drag.width;
    drag = null;
    dom.removeAttribute("data-resizing");
    if (hasChanged) {
      onResized(img.offsetWidth);
    }
  });
  return handle;
}

export function addResizeHandles(options: ResizeOptions): void {
  const handles = document.createElement("div");
  handles.classList.add("tiptap-resize-handles");
  handles.append(...CORNERS.map((corner) => createHandle(corner, options)));
  options.dom.append(handles);
}
