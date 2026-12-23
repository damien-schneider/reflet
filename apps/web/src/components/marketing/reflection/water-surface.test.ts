import { describe, expect, it } from "vitest";
import { waterShift } from "@/components/marketing/reflection/water-surface";

const STILL = { strength: 0, y: 0 };

function widestShift(depths: number[], ripple = STILL) {
  return Math.max(
    ...depths.map((depth) =>
      Math.abs(waterShift({ depth, height: 260 }, 400, ripple))
    )
  );
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => from + index);

describe("waterShift", () => {
  it("keeps the reflection attached to the shore and lets it sway further out", () => {
    expect(widestShift(range(0, 40))).toBeLessThan(
      widestShift(range(200, 260)) * 0.6
    );
  });

  it("stirs only the water near the pointer", () => {
    const stirred = { strength: 1, y: 60 };
    expect(widestShift(range(30, 90), stirred)).toBeGreaterThan(
      widestShift(range(30, 90))
    );
    expect(waterShift({ depth: 255, height: 260 }, 400, stirred)).toBeCloseTo(
      waterShift({ depth: 255, height: 260 }, 400, STILL),
      2
    );
  });
});
