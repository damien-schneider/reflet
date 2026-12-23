import { describe, expect, it } from "vitest";
import { drawStillCrowd } from "@/features/homepage/components/hero/crowd/paint/still-crowd";

describe("still crowd", () => {
  it("fills the window and leaves the asker to the page", () => {
    const file = drawStillCrowd();
    expect(file.match(/<use /g)?.length).toBeGreaterThan(300);
    expect(file).not.toContain('class="asker"');
    expect(file).not.toContain("NaN");
  });

  it("is the same crowd every time", () => {
    expect(drawStillCrowd()).toBe(drawStillCrowd());
  });
});
