import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { observeCrowdRoom } from "@/features/homepage/components/hero/crowd/canvas/crowd-room";

/** Tells the observer of an element that its size changed. */
const resized = new Map<Element, () => void>();

class SizeObserver {
  readonly #onResize: () => void;
  readonly #elements: Element[] = [];
  constructor(onResize: () => void) {
    this.#onResize = onResize;
  }
  disconnect() {
    for (const element of this.#elements) {
      resized.delete(element);
    }
  }
  observe(element: Element) {
    this.#elements.push(element);
    resized.set(element, this.#onResize);
  }
}

function buildRoom() {
  const room = document.createElement("section");
  const card = document.createElement("div");
  card.dataset.crowd = "card";
  room.append(card);
  return { card, onCard: vi.fn(), onRoom: vi.fn(), room };
}

describe("observeCrowdRoom", () => {
  let loadFonts: () => void = () => undefined;

  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", SizeObserver);
    const ready = new Promise<void>((resolve) => {
      loadFonts = resolve;
    });
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, "fonts");
    resized.clear();
  });

  it("tells a new card from a new room", () => {
    const { card, onCard, onRoom, room } = buildRoom();
    observeCrowdRoom(room, { onCard, onRoom });
    resized.get(card)?.();
    expect(onCard).toHaveBeenCalledTimes(1);
    expect(onRoom).not.toHaveBeenCalled();
    resized.get(room)?.();
    expect(onRoom).toHaveBeenCalledTimes(1);
  });

  it("looks again once the font has changed every width", async () => {
    const { onCard, onRoom, room } = buildRoom();
    observeCrowdRoom(room, { onCard, onRoom });
    loadFonts();
    await vi.waitFor(() => expect(onRoom).toHaveBeenCalledTimes(1));
  });

  it("stays silent after it was stopped, even when the font is late", async () => {
    const { onCard, onRoom, room } = buildRoom();
    observeCrowdRoom(room, { onCard, onRoom })();
    expect(resized.size).toBe(0);
    loadFonts();
    await document.fonts.ready;
    expect(onRoom).not.toHaveBeenCalled();
  });
});
