import { afterEach, expect, it, vi } from "vitest";
import { browserStorage } from "@/lib/safe-storage";

const block = () =>
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Access is denied.", "SecurityError");
  });

afterEach(() => {
  vi.restoreAllMocks();
  browserStorage.removeItem("choice");
});

it("keeps what the browser refuses until the page is left", () => {
  block();
  expect(browserStorage.getItem("choice")).toBeNull();
  expect(browserStorage.setItem("choice", "dark")).toBe(false);
  expect(browserStorage.getItem("choice")).toBe("dark");
  expect(browserStorage.keys()).toEqual(["choice"]);
  browserStorage.removeItem("choice");
  expect(browserStorage.getItem("choice")).toBeNull();
});

it("goes back to the browser once it takes something again", () => {
  const blocked = block();
  browserStorage.setItem("choice", "dark");
  blocked.mockRestore();
  expect(browserStorage.setItem("choice", "light")).toBe(true);
  expect(window.localStorage.getItem("choice")).toBe("light");
  window.localStorage.setItem("choice", "from another tab");
  expect(browserStorage.getItem("choice")).toBe("from another tab");
});
