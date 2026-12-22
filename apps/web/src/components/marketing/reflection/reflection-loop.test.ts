import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMirrorImage } from "@/components/marketing/reflection/mirror-text";
import { createReflectionLoop } from "@/components/marketing/reflection/reflection-loop";
import { drawWater } from "@/components/marketing/reflection/water-surface";

vi.mock("@/components/marketing/reflection/mirror-text", () => ({
  createMirrorImage: vi.fn(() => document.createElement("canvas")),
}));
vi.mock("@/components/marketing/reflection/water-surface", () => ({
  drawWater: vi.fn(),
}));

const FRAME_MS = 16;

function createLoop() {
  const canvas = document.createElement("canvas");
  Object.defineProperties(canvas, {
    clientHeight: { value: 200 },
    clientWidth: { value: 600 },
  });
  const source = document.createElement("h2");
  document.body.append(source);
  // jsdom has no canvas, and the water is replaced: any object will do.
  const context = {} as CanvasRenderingContext2D;
  return createReflectionLoop({ canvas, context, source });
}

const strength = () => vi.mocked(drawWater).mock.lastCall?.[2].strength;

describe("createReflectionLoop", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    document.body.replaceChildren();
  });

  it("does not mirror anything before somebody can see it", () => {
    const loop = createLoop();
    loop.refresh();
    loop.setMode("hidden");
    expect(createMirrorImage).not.toHaveBeenCalled();
    loop.setMode("still");
    loop.setMode("hidden");
    loop.setMode("still");
    expect(createMirrorImage).toHaveBeenCalledTimes(1);
    loop.refresh();
    expect(createMirrorImage).toHaveBeenCalledTimes(2);
  });

  it("stands still when motion is reduced", () => {
    createLoop().setMode("still");
    vi.advanceTimersByTime(FRAME_MS * 20);
    expect(drawWater).toHaveBeenCalledTimes(1);
  });

  it("calms down after it was stirred", () => {
    const loop = createLoop();
    loop.setMode("moving");
    loop.stir(40);
    vi.advanceTimersByTime(FRAME_MS * 3);
    expect(strength()).toBeGreaterThan(0);
    vi.advanceTimersByTime(FRAME_MS * 40);
    expect(strength()).toBe(0);
    loop.stop();
    vi.mocked(drawWater).mockClear();
    vi.advanceTimersByTime(FRAME_MS * 10);
    expect(drawWater).not.toHaveBeenCalled();
  });
});
