import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFrameClock } from "@/components/marketing/motion/frame-clock";

const FRAME_MS = 16;

describe("createFrameClock", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("stays still until it is resumed", () => {
    const render = vi.fn(() => 60);
    const clock = createFrameClock(render);
    clock.wake();
    vi.advanceTimersByTime(FRAME_MS * 10);
    expect(render).not.toHaveBeenCalled();
    clock.resume();
    vi.advanceTimersByTime(FRAME_MS * 10);
    expect(render.mock.calls.length).toBeGreaterThan(5);
    clock.pause();
    const drawn = render.mock.calls.length;
    vi.advanceTimersByTime(FRAME_MS * 10);
    expect(render).toHaveBeenCalledTimes(drawn);
  });

  it("draws less often when the scene asks for a lower rate", () => {
    const fast = vi.fn(() => 60);
    const slow = vi.fn(() => 30);
    const fastClock = createFrameClock(fast);
    const slowClock = createFrameClock(slow);
    fastClock.resume();
    slowClock.resume();
    vi.advanceTimersByTime(FRAME_MS * 60);
    expect(slow.mock.calls.length).toBeLessThan(fast.mock.calls.length * 0.6);
  });

  it("sleeps when the scene answers 0 and wakes on demand", () => {
    const render = vi.fn(() => 0);
    const clock = createFrameClock(render);
    clock.resume();
    vi.advanceTimersByTime(FRAME_MS * 10);
    expect(render).toHaveBeenCalledTimes(1);
    clock.wake();
    vi.advanceTimersByTime(FRAME_MS * 10);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it("never lets a long pause jump the scene forward", () => {
    const steps: number[] = [];
    const clock = createFrameClock(({ step }) => {
      steps.push(step);
      return 60;
    });
    clock.resume();
    vi.advanceTimersByTime(FRAME_MS * 3);
    clock.pause();
    vi.advanceTimersByTime(5000);
    clock.resume();
    vi.advanceTimersByTime(FRAME_MS * 3);
    expect(Math.max(...steps)).toBeLessThanOrEqual(50);
  });
});
