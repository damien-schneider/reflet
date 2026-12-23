import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

HTMLElement.prototype.scrollTo = vi.fn();
// jsdom runs no animations; Control UI's track highlight asks for them.
Element.prototype.getAnimations = () => [];

// The loader is a build step: it has nothing to call outside of Next.
vi.mock("next/font/local", () => ({
  default: () => ({ className: "", style: { fontFamily: "TestFont" } }),
}));

afterEach(() => {
  cleanup();
  // What one test typed is not a sentence that the next one goes on with.
  window.dispatchEvent(new Event("pointerdown"));
});
