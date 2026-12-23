import { vi } from "vitest";

class NoResizes implements ResizeObserver {
  readonly targets = new Set<Element>();

  disconnect(): void {
    this.targets.clear();
  }

  observe(target: Element): void {
    this.targets.add(target);
  }

  unobserve(target: Element): void {
    this.targets.delete(target);
  }
}

/** Popups measure and lists scroll. jsdom has no layout and does neither. */
export const pretendLayout = (): void => {
  vi.stubGlobal("ResizeObserver", NoResizes);
  Element.prototype.scrollIntoView = vi.fn();
};
