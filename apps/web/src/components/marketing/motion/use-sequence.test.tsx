import { Button } from "@ctrl-ui/react/ui/button";
import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSequence } from "@/components/marketing/motion/use-sequence";

const INTERVAL_MS = 100;
const STEPS = 3;
let tellView: (isIntersecting: boolean) => void = () => undefined;

class ViewObserver {
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    tellView = (isIntersecting) => act(() => callback([{ isIntersecting }]));
  }
  disconnect() {
    tellView = () => undefined;
  }
  observe() {
    /* The test decides what is in view. */
  }
}

function setReducedMotion(matches: boolean) {
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: () => undefined,
    matches,
    removeEventListener: () => undefined,
  }));
}

function Sequence() {
  const target = useRef<HTMLDivElement>(null);
  const { finish, isRunning, play, step } = useSequence(target, {
    intervalMs: INTERVAL_MS,
    steps: STEPS,
  });
  return (
    <div ref={target}>
      <output>{`${step} ${isRunning ? "running" : "still"}`}</output>
      <Button onClick={finish}>finish</Button>
      <Button onClick={play}>play</Button>
    </div>
  );
}

const state = () => screen.getByRole("status").textContent;
const wait = (steps: number) => {
  for (let passed = 0; passed < steps; passed += 1) {
    act(() => vi.advanceTimersByTime(INTERVAL_MS));
  }
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", ViewObserver);
  setReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useSequence", () => {
  it("rewinds out of sight and plays once it is in view", () => {
    render(<Sequence />);
    expect(state()).toBe("3 still");
    tellView(false);
    expect(state()).toBe("0 running");
    tellView(true);
    wait(1);
    expect(state()).toBe("1 running");
    wait(3);
    expect(state()).toBe("3 still");
  });

  it("can be skipped before it is in view", () => {
    render(<Sequence />);
    tellView(false);
    act(() => screen.getByRole("button", { name: "finish" }).click());
    tellView(true);
    wait(1);
    expect(state()).toBe("3 still");
  });

  it("stays finished when it is in view from the start", () => {
    render(<Sequence />);
    tellView(true);
    wait(2);
    expect(state()).toBe("3 still");
  });

  it("can be played again and skipped", () => {
    render(<Sequence />);
    tellView(true);
    act(() => screen.getByRole("button", { name: "play" }).click());
    wait(1);
    expect(state()).toBe("1 running");
    act(() => screen.getByRole("button", { name: "finish" }).click());
    expect(state()).toBe("3 still");
  });

  it("keeps running when it comes into view after it was started", () => {
    render(<Sequence />);
    act(() => screen.getByRole("button", { name: "play" }).click());
    tellView(true);
    wait(1);
    expect(state()).toBe("1 running");
  });

  it("never moves for visitors who want less motion", () => {
    setReducedMotion(true);
    render(<Sequence />);
    tellView(false);
    act(() => screen.getByRole("button", { name: "play" }).click());
    expect(state()).toBe("3 still");
  });
});
