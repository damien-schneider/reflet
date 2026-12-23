import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { useShownReleases } from "@/features/portal/changelog/use-shown-releases";

const ids = Array.from({ length: 25 }, (_, index) => `r${index}`);

afterEach(() => window.history.replaceState(null, "", "/"));

it("shows ten and offers the rest", () => {
  const { result } = renderHook(() => useShownReleases(ids));
  expect(result.current).toMatchObject({ left: 15, shown: 10 });
  act(() => result.current.showMore());
  expect(result.current).toMatchObject({ left: 5, shown: 20 });
});

it("reaches an old release that an email links to", () => {
  window.history.replaceState(null, "", "/acme/changelog#release-r21");
  const { result } = renderHook(() => useShownReleases(ids));
  expect(result.current.shown).toBe(22);
});

it("follows a link to another release on the same page", () => {
  const { result } = renderHook(() => useShownReleases(ids));
  act(() => {
    window.history.replaceState(null, "", "#release-r14");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
  expect(result.current.shown).toBe(15);
});
