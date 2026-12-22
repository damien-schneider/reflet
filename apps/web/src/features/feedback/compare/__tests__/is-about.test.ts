import { describe, expect, it } from "vitest";
import { isAbout } from "@/features/feedback/compare/is-about";

const DARK = { description: "For the night shift", title: "Dark reports" };

describe("a request about the same thing", () => {
  it("shares a word that means something", () => {
    expect(isAbout("Reports in PDF")(DARK)).toBe(true);
    expect(isAbout("NIGHT mode")(DARK)).toBe(true);
  });

  it("does not only share small words", () => {
    expect(isAbout("Pay for the app")(DARK)).toBe(false);
    expect(isAbout("")(DARK)).toBe(false);
  });
});
