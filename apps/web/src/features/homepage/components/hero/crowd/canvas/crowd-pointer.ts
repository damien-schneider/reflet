import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";

interface CrowdPointerOptions {
  canvas: HTMLCanvasElement;
  /** Where the mouse is, or null once it has left. */
  onLook: (point: Point | null) => void;
  onPick: (person: number) => void;
  personAt: (point: Point) => number | null;
  /** The headline and the card lie over the canvas, so the room listens. */
  room: HTMLElement;
}

/** People look at the mouse and join when they are clicked. */
export function observeCrowdPointer({
  canvas,
  onLook,
  onPick,
  personAt,
  room,
}: CrowdPointerOptions) {
  const listeners = new AbortController();
  const { signal } = listeners;

  function pointOf(event: MouseEvent): Point {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function follow(event: PointerEvent) {
    if (event.pointerType !== "mouse") {
      return;
    }
    const point = pointOf(event);
    const isOverPerson = event.target === canvas && personAt(point) !== null;
    canvas.toggleAttribute("data-over-person", isOverPerson);
    onLook(point);
  }

  function forget() {
    canvas.removeAttribute("data-over-person");
    onLook(null);
  }

  function pick(event: MouseEvent) {
    const person = personAt(pointOf(event));
    if (person !== null) {
      onPick(person);
    }
  }

  room.addEventListener("pointermove", follow, { passive: true, signal });
  room.addEventListener("pointerleave", forget, { signal });
  canvas.addEventListener("click", pick, { signal });
  return () => listeners.abort();
}
