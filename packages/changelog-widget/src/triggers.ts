const GAP_PX = 8;
const MARGIN_PX = 16;
/** Less room than this under the element, and the panel opens above it. */
const ENOUGH_ROOM_PX = 360;
/** Under this width the panel is a sheet at the bottom, placed by its styles. */
const PHONE_PX = 480;

/** The elements of the page that open the notes, with the count they show. */
export class Triggers {
  private readonly elements: Element[];
  private readonly onToggle: (trigger: Element) => void;

  constructor(selector: string, onToggle: (trigger: Element) => void) {
    this.onToggle = onToggle;
    this.elements = [...document.querySelectorAll(selector)];
    for (const element of this.elements) {
      element.addEventListener("click", this.onClick);
      element.setAttribute("aria-haspopup", "dialog");
    }
  }

  destroy(): void {
    for (const element of this.elements) {
      element.removeEventListener("click", this.onClick);
    }
  }

  showCount(count: number): void {
    for (const element of this.elements) {
      const badge = element.querySelector<HTMLElement>(
        "[data-reflet-changelog-badge]"
      );
      if (badge) {
        badge.textContent = count > 0 ? String(count) : "";
        badge.style.display = count > 0 ? "inline-flex" : "none";
      }
    }
  }

  private readonly onClick = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget instanceof Element) {
      this.onToggle(event.currentTarget);
    }
  };
}

/** Puts the panel next to what opened it, wherever there is the most room. */
export const placeNextTo = (panel: HTMLElement, trigger: Element): void => {
  const { style } = panel;
  const { innerHeight, innerWidth } = window;
  if (innerWidth <= PHONE_PX || !trigger.isConnected) {
    panel.removeAttribute("style");
    return;
  }
  const { bottom, left, top } = trigger.getBoundingClientRect();
  const below = innerHeight - bottom;
  const isBelow = below >= ENOUGH_ROOM_PX || below >= top;
  const room = (isBelow ? below : top) - GAP_PX - MARGIN_PX;
  const furthest = innerWidth - panel.offsetWidth - MARGIN_PX;
  style.top = isBelow ? `${bottom + GAP_PX}px` : "auto";
  style.bottom = isBelow ? "auto" : `${innerHeight - top + GAP_PX}px`;
  style.left = `${Math.max(MARGIN_PX, Math.min(left, furthest))}px`;
  style.maxHeight = `${Math.max(room, 0)}px`;
};
