import { describe, expect, it } from "vitest";
import { createSharpness } from "@/features/homepage/components/hero/crowd/paint/crowd-sharpness";

const RETINA = 2;

function drawFrames(waits: readonly number[], count: number) {
  const sharpness = createSharpness();
  let changes = 0;
  for (let frame = 0; frame < count; frame += 1) {
    if (sharpness.easeOff(waits[frame % waits.length] ?? 0)) {
      changes += 1;
    }
  }
  return { changes, ratio: sharpness.ratio(RETINA) };
}

describe("createSharpness", () => {
  it("never draws more than two pixels per pixel", () => {
    expect(createSharpness().ratio(3)).toBe(2);
    expect(createSharpness().ratio(1)).toBe(1);
  });

  it("stays sharp at 60 frames a second, and at 30 to save power", () => {
    expect(drawFrames([16.7], 5000).ratio).toBe(RETINA);
    expect(drawFrames([32, 36, 33, 34], 5000).ratio).toBe(RETINA);
  });

  it("forgives a hiccup", () => {
    expect(drawFrames([120, 16, 16, 16], 5000).ratio).toBe(RETINA);
  });

  it("gives up pixels once when every frame is slow", () => {
    expect(drawFrames([55], 200)).toEqual({ changes: 1, ratio: 1 });
  });
});
