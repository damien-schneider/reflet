import { describe, expect, it } from "vitest";
import { closeMarks } from "@/components/written/close-marks";

describe("closeMarks", () => {
  it.each([
    ["Faster **sea", "Faster **sea**"],
    ["Run `bun", "Run `bun`"],
    ["Faster **search** and", "Faster **search** and"],
    ["No longer ~~slow", "No longer ~~slow~~"],
  ])("closes a mark that is still open: %s", (written, shown) => {
    expect(closeMarks(written)).toBe(shown);
  });

  it("drops a mark that has no words yet", () => {
    expect(closeMarks("Faster **")).toBe("Faster");
  });

  it("looks at the last line only", () => {
    expect(closeMarks("2 ** 3\nNext")).toBe("2 ** 3\nNext");
  });

  it("leaves the start of a code block alone", () => {
    expect(closeMarks("Example\n```ts")).toBe("Example\n```ts");
  });
});
