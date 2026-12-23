import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCrowdLoop } from "@/features/homepage/components/hero/crowd/canvas/crowd-loop";
import { createDirector } from "@/features/homepage/components/hero/crowd/crowd-director";

const FRAME_MS = 16;
const POINTER = { x: 10, y: 20 };

function startLoop() {
  const director = createDirector();
  const advance = vi.spyOn(director, "advance");
  const settle = vi.spyOn(director, "settle");
  const surface = { easeOff: vi.fn(), invalidate: vi.fn(), paint: vi.fn() };
  return {
    advance,
    loop: createCrowdLoop({ director, surface }),
    settle,
    surface,
  };
}

const passFrames = (count: number) =>
  vi.advanceTimersByTime(FRAME_MS * count + 1);

describe("createCrowdLoop", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("paints nothing while nobody can see it", () => {
    const { loop, surface } = startLoop();
    loop.redraw();
    loop.refresh();
    passFrames(10);
    expect(surface.paint).not.toHaveBeenCalled();
  });

  it("fills the canvas the moment it comes into view", () => {
    const { loop, surface } = startLoop();
    loop.setMode("moving");
    expect(surface.paint).toHaveBeenCalledTimes(1);
  });

  it("leaves a change of scene to the next frame, however often it is told", () => {
    const { loop, surface } = startLoop();
    loop.setMode("moving");
    passFrames(4);
    surface.paint.mockClear();
    loop.refresh();
    loop.refresh();
    expect(surface.paint).not.toHaveBeenCalled();
    passFrames(1);
    expect(surface.paint).toHaveBeenCalledTimes(1);
    expect(surface.invalidate).toHaveBeenCalled();
  });

  it("sleeps without ripples until the mouse comes by", () => {
    const { advance, loop, surface } = startLoop();
    loop.setMode("moving");
    loop.setRipples(false);
    passFrames(10);
    surface.paint.mockClear();
    passFrames(20);
    expect(surface.paint).not.toHaveBeenCalled();
    loop.lookAt(POINTER);
    passFrames(2);
    expect(surface.paint).toHaveBeenCalledTimes(1);
    expect(advance.mock.lastCall?.[0].pointer).toEqual(POINTER);
  });

  it("shows the end of every scene when motion is reduced", () => {
    const { advance, loop, settle, surface } = startLoop();
    loop.setMode("still");
    loop.lookAt(POINTER);
    loop.refresh();
    expect(settle).toHaveBeenCalledTimes(2);
    expect(surface.paint).toHaveBeenCalledTimes(2);
    expect(advance.mock.lastCall?.[0].pointer).toBeNull();
    passFrames(20);
    expect(surface.paint).toHaveBeenCalledTimes(2);
  });

  it("stops for good", () => {
    const { loop, surface } = startLoop();
    loop.setMode("moving");
    loop.stop();
    surface.paint.mockClear();
    passFrames(20);
    expect(surface.paint).not.toHaveBeenCalled();
  });
});
