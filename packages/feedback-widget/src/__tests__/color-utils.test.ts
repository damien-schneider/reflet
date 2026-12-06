import { describe, expect, it } from "vitest";
import { createWidgetColors, readableTextOn } from "../color-utils";

describe("readableTextOn", () => {
  it("puts black text on light brand colors and white text on dark ones", () => {
    expect(readableTextOn("#facc15")).toBe("#000000");
    expect(readableTextOn("#fff")).toBe("#000000");
    expect(readableTextOn("#59724b")).toBe("#ffffff");
    expect(readableTextOn("#1e3a8a")).toBe("#ffffff");
  });

  it("keeps white text when the color is not hex", () => {
    expect(readableTextOn("rebeccapurple")).toBe("#ffffff");
  });

  it("derives the header overlays from the chosen text color", () => {
    const colors = createWidgetColors("#facc15", false);
    expect(colors.onPrimary).toBe("#000000");
    expect(colors.onPrimaryOverlay).toBe("rgb(0 0 0 / 12%)");
  });
});
