import { describe, expect, it } from "vitest";
import type { VisibleViewport } from "../../visible-viewport";
import { labelTop, noteCardPosition } from "../picker-placement";

const view: VisibleViewport = {
  bottom: 0,
  height: 800,
  left: 0,
  right: 0,
  top: 0,
  width: 1000,
};
const card = { height: 120, width: 320 };

describe("noteCardPosition", () => {
  it("sits under the element", () => {
    expect(
      noteCardPosition(new DOMRect(100, 100, 200, 40), view, card)
    ).toEqual({ left: 100, top: 150 });
  });

  it("moves above an element at the bottom of the window", () => {
    expect(
      noteCardPosition(new DOMRect(100, 740, 200, 40), view, card)
    ).toEqual({ left: 100, top: 610 });
  });

  it("goes beside an element that leaves no room above or below", () => {
    expect(noteCardPosition(new DOMRect(0, 0, 300, 800), view, card)).toEqual({
      left: 310,
      top: 12,
    });
    expect(noteCardPosition(new DOMRect(700, 0, 300, 800), view, card)).toEqual(
      { left: 370, top: 12 }
    );
  });

  it("stays on screen over an element that covers the whole window", () => {
    expect(noteCardPosition(new DOMRect(0, 0, 1000, 800), view, card)).toEqual({
      left: 12,
      top: 668,
    });
  });
});

describe("labelTop", () => {
  it("prefers the space above, then below, then the inside of the element", () => {
    expect(labelTop(new DOMRect(0, 100, 50, 50), view)).toBe(70);
    expect(labelTop(new DOMRect(0, 10, 50, 50), view)).toBe(66);
    expect(labelTop(new DOMRect(0, -50, 50, 900), view)).toBe(6);
  });
});
