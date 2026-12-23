import { renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { announceDeparture } from "@/lib/departure";
import { visit } from "@/testing/fake-navigation";

const setup = () =>
  renderHook(({ isOpen }) => useLeaveSignal(isOpen), {
    initialProps: { isOpen: true },
    wrapper: StrictMode,
  });

beforeEach(() => visit("/dashboard/acme/surveys"));

describe("useLeaveSignal", () => {
  it("says so when the dialog around it closes", () => {
    const { rerender, result } = setup();
    const signal = result.current();
    expect(signal.aborted).toBe(false);
    rerender({ isOpen: false });
    expect(signal.aborted).toBe(true);
  });

  it("starts over when the dialog opens again", () => {
    const { rerender, result } = setup();
    const first = result.current();
    rerender({ isOpen: false });
    rerender({ isOpen: true });
    expect(result.current().aborted).toBe(false);
    expect(first.aborted).toBe(true);
  });

  it("says so when somebody chose another page, which still loads", () => {
    const { result } = setup();
    const signal = result.current();
    announceDeparture("/dashboard/acme/health");
    expect(signal.aborted).toBe(true);
  });

  it("says so to a form that was replaced before they left", () => {
    const { result, unmount } = setup();
    const signal = result.current();
    unmount();
    visit("/dashboard/acme/health");
    expect(signal.aborted).toBe(true);
  });

  it("does not take a form that is replaced on the same page for leaving", () => {
    const { result, unmount } = setup();
    const signal = result.current();
    visit("/dashboard/acme/surveys?status=draft");
    unmount();
    expect(signal.aborted).toBe(false);
  });
});
