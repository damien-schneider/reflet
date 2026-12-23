import { vi } from "vitest";

class StillObserver {
  disconnect = vi.fn();
  observe = vi.fn();
  unobserve = vi.fn();
}

/** What jsdom lacks. Nothing ever scrolls into view, so examples stand still. */
export const stubViewport = () => {
  vi.stubGlobal("IntersectionObserver", StillObserver);
  vi.stubGlobal("ResizeObserver", StillObserver);
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: vi.fn(),
    matches: false,
    removeEventListener: vi.fn(),
  }));
};
