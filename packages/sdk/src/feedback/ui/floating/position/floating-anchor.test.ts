import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  anchorFor,
  clampPosition,
  edgesOf,
  floatingStyles,
  sameOr,
} from "./floating-anchor";

const panel = new DOMRect(0, 0, 200, 100);

beforeEach(() => {
  vi.stubGlobal("innerWidth", 1000);
  vi.stubGlobal("innerHeight", 800);
});

describe("clampPosition", () => {
  it("leaves a point that fits where it is", () => {
    expect(clampPosition({ x: 300, y: 200 }, panel)).toEqual({
      x: 300,
      y: 200,
    });
  });

  it("keeps a gap to every edge of the window", () => {
    expect(clampPosition({ x: -50, y: -50 }, panel)).toEqual({ x: 12, y: 12 });
    expect(clampPosition({ x: 5000, y: 5000 }, panel)).toEqual({
      x: 788,
      y: 688,
    });
  });
});

describe("anchorFor", () => {
  it("measures from the corner the element belongs to", () => {
    const point = { x: 700, y: 600 };
    expect(anchorFor(point, panel, edgesOf("bottom-right"))).toEqual({
      x: 100,
      y: 100,
    });
    expect(anchorFor(point, panel, edgesOf("top-left"))).toEqual(point);
  });
});

describe("sameOr", () => {
  it("keeps the current object when nothing moved", () => {
    const current = { x: 1, y: 2 };
    expect(sameOr(current, { x: 1, y: 2 })).toBe(current);
    expect(sameOr(current, { x: 1, y: 3 })).toEqual({ x: 1, y: 3 });
    expect(sameOr(null, { x: 1, y: 2 })).toEqual({ x: 1, y: 2 });
  });
});

describe("floatingStyles", () => {
  const viewport = {
    bottom: 30,
    height: 770,
    left: 0,
    right: 5,
    top: 0,
    width: 995,
  };

  it("only pins the element once it was moved", () => {
    const edges = edgesOf("bottom-right");
    const resting = floatingStyles({
      anchorSelector: ".panel",
      edges,
      position: null,
      viewport,
    });
    const moved = floatingStyles({
      anchorSelector: ".panel",
      edges,
      position: { x: 10, y: 20 },
      viewport,
    });
    expect(resting).toContain("--rf-viewport-bottom: 30px");
    expect(resting).not.toContain("data-moved");
    expect(moved).toContain("right: 15px; bottom: 50px;");
  });
});
