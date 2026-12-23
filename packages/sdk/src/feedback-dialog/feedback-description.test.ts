import { describe, expect, it } from "vitest";
import { feedbackDescription } from "./feedback-description";

describe("feedbackDescription", () => {
  it("trims what the visitor wrote", () => {
    expect(feedbackDescription("  The export is empty. ")).toBe(
      "The export is empty."
    );
  });

  it("says so when there are no details", () => {
    expect(feedbackDescription("  ")).toBe("No additional details provided.");
  });
});
