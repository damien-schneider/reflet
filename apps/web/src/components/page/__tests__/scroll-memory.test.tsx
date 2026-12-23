import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startTraversal } from "@/components/page/pane/scroll-memory";
import { ScrollPane } from "@/components/page/pane/scroll-pane";

/** jsdom lays nothing out: this is how far each viewport can scroll. */
let maxScroll = 2000;
let grow: (() => void) | null = null;

class ResizeWatcher implements ResizeObserver {
  disconnect = vi.fn<() => void>();
  observe = vi.fn<() => void>();
  unobserve = vi.fn<() => void>();

  constructor(callback: ResizeObserverCallback) {
    grow = () => callback([], this);
  }
}

const openPage = (path: string) => {
  const viewportRef: { current: HTMLDivElement | null } = { current: null };
  window.history.pushState(null, "", path);
  const { unmount } = render(
    <ScrollPane isPage viewportRef={viewportRef}>
      content
    </ScrollPane>
  );
  const viewport = viewportRef.current;
  if (!viewport) {
    throw new Error("The pane has no viewport");
  }
  return {
    scrollTo: (top: number) => {
      viewport.scrollTop = top;
      viewport.dispatchEvent(new Event("scroll"));
    },
    unmount,
    viewport,
  };
};

const goBackTo = (path: string) => {
  window.history.pushState(null, "", path);
  startTraversal();
};

describe("where a page was left", () => {
  beforeEach(() => {
    maxScroll = 2000;
    vi.stubGlobal("ResizeObserver", ResizeWatcher);
    const tops = new WeakMap<Element, number>();
    vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(
      function (this: Element) {
        return tops.get(this) ?? 0;
      }
    );
    vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(
      function (this: Element, top: number) {
        tops.set(this, Math.min(top, maxScroll));
      }
    );
  });

  it("is where the back button returns to", () => {
    const list = openPage("/dashboard/acme/surveys");
    list.scrollTo(640);
    list.unmount();
    openPage("/dashboard/acme/project/general").unmount();
    goBackTo("/dashboard/acme/surveys");
    expect(openPage("/dashboard/acme/surveys").viewport.scrollTop).toBe(640);
  });

  it("is where a link up from something it listed returns to", () => {
    const list = openPage("/dashboard/acme/changelog");
    list.scrollTo(300);
    list.unmount();
    openPage("/dashboard/acme/changelog/r1/edit").unmount();
    expect(openPage("/dashboard/acme/changelog").viewport.scrollTop).toBe(300);
  });

  it("is forgotten when somebody comes from another section", () => {
    const list = openPage("/dashboard/acme/roadmap");
    list.scrollTo(300);
    list.unmount();
    openPage("/dashboard/acme/status").unmount();
    expect(openPage("/dashboard/acme/roadmap").viewport.scrollTop).toBe(0);
  });

  it("waits for the content, also when a skeleton came first", () => {
    const list = openPage("/dashboard/acme/feedback/review");
    list.scrollTo(900);
    list.unmount();
    openPage("/dashboard/acme/feedback/review/x").unmount();
    maxScroll = 0;
    openPage("/dashboard/acme/feedback/review").unmount();
    maxScroll = 100;
    const { viewport } = openPage("/dashboard/acme/feedback/review");
    expect(viewport.scrollTop).toBe(100);
    maxScroll = 2000;
    grow?.();
    expect(viewport.scrollTop).toBe(900);
  });
});
