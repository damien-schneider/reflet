/** The widgets a page can have at once, from the corner of the screen upwards. */
const ORDER = ["chat", "feedback", "changelog", "survey"] as const;
export type WidgetKind = (typeof ORDER)[number];

type Place = "everywhere" | "left" | "right";

interface Seat {
  /** Where its open panel or its survey lies. */
  covers: Place | null;
  height: number;
  host: HTMLElement;
  kind: WidgetKind;
  /** Where its button or its card waits. */
  side: Place | null;
}

declare global {
  interface Window {
    /** Each widget is a script of its own, so they meet here. */
    __refletCorners?: Seat[];
  }
}

const GAP = 12;
/** An open panel, of a script widget or of the SDK, and a survey. */
const COVERS = ".panel.floating,.root>.panel,.rfs-layer";

/** A script widget says it with a class, the SDK and a survey with a position. */
const placeOf = (element: Element): Place => {
  if (element.closest(".left,[data-position$=left]")) {
    return "left";
  }
  return element.closest(".right,[data-position$=right]")
    ? "right"
    : "everywhere";
};

/**
 * Stacks what waits in a corner, and hides it while something lies over it. A
 * panel in the place of its own button covers only the others: closing it gives
 * the button back with the focus, and a hidden button cannot take that.
 */
const settle = (): void => {
  const seats = (window.__refletCorners ?? [])
    .filter(({ host }) => host.isConnected)
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  window.__refletCorners = seats;
  const taken: Record<Place, number> = { everywhere: 0, left: 0, right: 0 };
  for (const seat of seats) {
    const { height, host, side } = seat;
    const covered = seats.flatMap((other) =>
      other === seat && !side ? [] : (other.covers ?? [])
    );
    host.toggleAttribute(
      "data-covered",
      covered.some((place) => place === "everywhere" || place === side)
    );
    host.toggleAttribute("data-crowded", covered.length > 0);
    if (side) {
      host.style.setProperty("--rf-lift", `${taken[side]}px`);
      taken[side] += height + GAP;
    }
  }
};

interface CornerWidget {
  host: HTMLElement;
  kind: WidgetKind;
  root: ShadowRoot;
}

/**
 * Makes room for the other widgets of the page, whatever the order they load
 * in. Returns what to run once the widget has left.
 */
export const shareCorners = ({
  host,
  kind,
  root,
}: CornerWidget): (() => void) => {
  const seat: Seat = { covers: null, height: 0, host, kind, side: null };
  window.__refletCorners = [...(window.__refletCorners ?? []), seat];
  const read = (): void => {
    const cover = root.querySelector(COVERS);
    const waiting = root.querySelector<HTMLElement>(".launcher,.card");
    seat.covers = cover && placeOf(cover);
    // Only the lower corners have more than one thing waiting.
    seat.side =
      waiting && !waiting.closest("[data-position^=top]")
        ? placeOf(waiting)
        : null;
    seat.height = waiting?.offsetHeight ?? 0;
    settle();
  };
  const observer = new MutationObserver(read);
  observer.observe(root, {
    attributeFilter: ["data-position"],
    childList: true,
    subtree: true,
  });
  read();
  return () => {
    observer.disconnect();
    settle();
  };
};
