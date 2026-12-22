import { describe, expect, it } from "vitest";
import type { ScreenshotDraft } from "../../../types";
import { canRefreshAutomatically } from "./use-screenshot-drafts";

function draft(overrides: Partial<ScreenshotDraft> = {}): ScreenshotDraft {
  return {
    annotations: [],
    context: {},
    id: "shot",
    image: {
      blob: new Blob(),
      height: 600,
      mimeType: "image/png",
      objectUrl: "blob:shot",
      width: 800,
    },
    source: "automatic",
    ...overrides,
  };
}

describe("canRefreshAutomatically", () => {
  it("follows the page while the automatic screenshot is untouched", () => {
    expect(canRefreshAutomatically([draft()], null)).toBe(true);
    expect(
      canRefreshAutomatically([], { id: "next", source: "automatic" })
    ).toBe(true);
  });

  it("stops once there is nothing automatic to refresh", () => {
    expect(canRefreshAutomatically([], null)).toBe(false);
    expect(canRefreshAutomatically([draft({ source: "manual" })], null)).toBe(
      false
    );
    expect(
      canRefreshAutomatically([draft()], { id: "next", source: "manual" })
    ).toBe(false);
  });

  it("stops once the reporter drew on it or added another one", () => {
    const drawnOn = draft({
      annotations: [
        {
          color: "#f00",
          end: { x: 1, y: 1 },
          id: "a",
          start: { x: 0, y: 0 },
          tool: "arrow",
        },
      ],
    });
    expect(canRefreshAutomatically([drawnOn], null)).toBe(false);
    expect(
      canRefreshAutomatically([draft(), draft({ id: "second" })], null)
    ).toBe(false);
  });
});
